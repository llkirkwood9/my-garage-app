import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Attachment } from "../Models/Attachment";
import type { InspectionItem, InspectionStatus } from "../Models/Inspection";
import type { Vehicle } from "../Models/Vehicle";
import { NumberInput, ParseWholeNumber, Today } from "../Lib/Format";
import { TemplateItems, WithFollowUps } from "../Lib/InspectionRules";
import { Limits } from "../Lib/Limits";
import { AddPhotos, DeletePhotoFiles, PhotoUri } from "../Lib/Photos";
import type { PhotoSource } from "../Lib/Photos";
import { PrintPage } from "../Lib/Print";
import type { PrintAction } from "../Lib/Print";
import { InspectionReport } from "../Lib/Reports";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { VehicleName } from "../Lib/VehicleRules";
import { DeleteInspection, GetInspection, SaveInspection } from "../Services/InspectionServices";
import { GetVehicle } from "../Services/VehicleServices";
import { useUnsavedChanges } from "./UseUnsavedChanges";

/** An item as edited: a key to list it by, and its follow-up days as typed. */
export type ItemDraft = InspectionItem & {
    key: string;
    followUpText: string;
};

/** The inspection as typed. */
export type InspectionForm = {
    inspectionDate: string;
    odometer: string;
    inspector: string;
    notes: string;
    items: ItemDraft[];
};

let nextKey = 1;

/**
 * Turns a saved or template item into one being edited.
 * @param item The item.
 * @returns The draft.
 */
const ToDraft = (item: InspectionItem): ItemDraft => ({
    ...item,
    attachments: item.attachments ?? [],
    key: `item-${nextKey++}`,
    followUpText: NumberInput(item.followUpDays),
});

/**
 * The inspection screen: one inspection's items, colours, notes and photos, new or existing.
 * @param vehicleId The vehicle.
 * @param inspectionId The inspection, or null for a new one.
 * @returns The form, loading state, and actions.
 */
export const useInspectionEditor = (vehicleId: number | null, inspectionId: number | null) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [form, setForm] = useState<InspectionForm>({
        inspectionDate: Today(),
        odometer: "",
        inspector: "",
        notes: "",
        items: [],
    });
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [initial, setInitial] = useState<string | null>(null);
    const [notFound, setNotFound] = useState<boolean>(false);
    // Photos added since the screen opened and not saved yet; removing one deletes its file.
    const unsaved = useRef<Set<string>>(new Set());

    const unsavedChanges = useUnsavedChanges(initial !== null && JSON.stringify(form) !== initial);

    /**
     * Starts the form off; anything different from this counts as unsaved.
     * @param start The form as loaded.
     */
    const begin = (start: InspectionForm) => {
        setForm(start);
        setInitial(JSON.stringify(start));
    };

    /**
     * Reads the vehicle and, for an existing inspection, the inspection; a new one starts from the
     * standard checklist.
     */
    const load = useCallback(async () => {
        if (!vehicleId) {
            setNotFound(true);
            setLoading(false);
            return;
        }
        const found = await GetVehicle(vehicleId);
        setVehicle(found);
        if (!inspectionId) {
            begin({
                inspectionDate: Today(),
                odometer: NumberInput(found?.odometer),
                inspector: "",
                notes: "",
                items: TemplateItems().map(ToDraft),
            });
            setNotFound(!found);
            setLoading(false);
            return;
        }
        const inspection = await GetInspection(inspectionId);
        if (!inspection || inspection.vehicleId !== vehicleId) {
            setNotFound(true);
        } else {
            begin({
                inspectionDate: inspection.inspectionDate ?? Today(),
                odometer: NumberInput(inspection.odometer),
                inspector: inspection.inspector ?? "",
                notes: inspection.notes ?? "",
                items: (inspection.items ?? []).map(ToDraft),
            });
        }
        setLoading(false);
    }, [vehicleId, inspectionId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Picks up items marked dealt with elsewhere, by logging their repair, without touching
     * anything else being edited - or saving here would undo it.
     */
    const refreshResolved = async () => {
        if (!inspectionId || initial === null) return;
        const saved = await GetInspection(inspectionId);
        const before = JSON.parse(initial) as InspectionForm;
        const changed = new Map<number, string | null>();
        for (const item of saved?.items ?? []) {
            const known = before.items.find((i) => i.id === item.id);
            const resolvedAt = item.resolvedAt ?? null;
            if (known && resolvedAt !== (known.resolvedAt ?? null))
                changed.set(item.id!, resolvedAt);
        }
        if (changed.size === 0) return;
        const apply = (current: InspectionForm): InspectionForm => ({
            ...current,
            items: current.items.map((item) =>
                item.id && changed.has(item.id)
                    ? { ...item, resolvedAt: changed.get(item.id) }
                    : item
            ),
        });
        setForm(apply);
        setInitial(JSON.stringify(apply(before)));
    };

    /**
     * Changes one of the inspection's own fields.
     * @param field The field.
     * @param value Its new value.
     */
    const setField = <K extends Exclude<keyof InspectionForm, "items">>(
        field: K,
        value: InspectionForm[K]
    ) => setForm((current) => ({ ...current, [field]: value }));

    /**
     * Changes an item.
     * @param key The item.
     * @param changes What changes.
     */
    const setItem = (key: string, changes: Partial<ItemDraft>) =>
        setForm((current) => ({
            ...current,
            items: current.items.map((item) => (item.key === key ? { ...item, ...changes } : item)),
        }));

    /**
     * Sets an item's colour. Going back to green or N/A clears a "dealt with" mark.
     * @param key The item.
     * @param status The colour.
     */
    const setStatus = (key: string, status: InspectionStatus) =>
        setItem(
            key,
            status === "Yellow" || status === "Red" ? { status } : { status, resolvedAt: null }
        );

    /**
     * Adds an item to the end of the list.
     * @param name The item's name.
     */
    const addItem = (name: string) => {
        const trimmed = name.trim();
        if (!trimmed) return;
        setForm((current) => ({
            ...current,
            items: [
                ...current.items,
                ToDraft({ name: trimmed, status: "NA", notes: "", attachments: [] }),
            ],
        }));
    };

    /**
     * Takes an item off the inspection, with any photos added since it opened.
     * @param key The item.
     */
    const removeItem = (key: string) => {
        const item = form.items.find((i) => i.key === key);
        const fresh = (item?.attachments ?? [])
            .map((a) => a.fileName!)
            .filter((n) => unsaved.current.has(n));
        fresh.forEach((name) => unsaved.current.delete(name));
        DeletePhotoFiles(fresh);
        setForm((current) => ({ ...current, items: current.items.filter((i) => i.key !== key) }));
    };

    /**
     * Marks every item not yet checked as good, for a quick pass over a healthy vehicle.
     */
    const markRestGood = () =>
        setForm((current) => ({
            ...current,
            items: current.items.map((item) =>
                item.status === "NA" ? { ...item, status: "Green" } : item
            ),
        }));

    /**
     * Adds photos to an item from the camera or library.
     * @param key The item.
     * @param source Camera or library.
     */
    const addPhotos = async (key: string, source: PhotoSource) => {
        const item = form.items.find((i) => i.key === key);
        const names = await AddPhotos(source, Limits.photos - (item?.attachments?.length ?? 0));
        names.forEach((name) => unsaved.current.add(name));
        if (names.length)
            setForm((current) => ({
                ...current,
                items: current.items.map((i) =>
                    i.key === key
                        ? {
                              ...i,
                              attachments: [
                                  ...(i.attachments ?? []),
                                  ...names.map((fileName) => ({
                                      fileName,
                                      uri: PhotoUri(fileName),
                                  })),
                              ],
                          }
                        : i
                ),
            }));
    };

    /**
     * Takes a photo off an item; a saved one's file goes when the inspection is saved.
     * @param key The item.
     * @param attachment The photo.
     */
    const removePhoto = (key: string, attachment: Attachment) => {
        if (attachment.fileName && unsaved.current.has(attachment.fileName)) {
            unsaved.current.delete(attachment.fileName);
            DeletePhotoFiles([attachment.fileName]);
        }
        setForm((current) => ({
            ...current,
            items: current.items.map((i) =>
                i.key === key
                    ? {
                          ...i,
                          attachments: (i.attachments ?? []).filter(
                              (a) => a.fileName !== attachment.fileName
                          ),
                      }
                    : i
            ),
        }));
    };

    /**
     * The inspection as it will be saved.
     * @returns The inspection.
     */
    const toInspection = () => ({
        id: inspectionId ?? undefined,
        vehicleId: vehicleId ?? undefined,
        inspectionDate: form.inspectionDate,
        odometer: ParseWholeNumber(form.odometer),
        inspector: form.inspector,
        notes: form.notes,
        items: form.items.map(({ key: _key, followUpText, ...item }) => ({
            ...item,
            followUpDays: ParseWholeNumber(followUpText),
        })),
    });

    /**
     * Saves the inspection and goes back.
     * @returns True when it was saved.
     */
    const save = async (): Promise<boolean> => {
        if (!vehicleId) return false;
        setSaving(true);
        const saved = await SaveInspection(toInspection());
        setSaving(false);
        if (!saved) return false;
        unsaved.current.clear();
        unsavedChanges.allowLeaving();
        Toast.Success(inspectionId ? "Inspection saved." : "Inspection logged.");
        if (router.canGoBack()) router.back();
        else router.replace(AsHref(Links.vehicle(vehicleId)));
        return true;
    };

    /**
     * Deletes the inspection and goes back.
     * @returns True when it was deleted.
     */
    const deleteInspection = async (): Promise<boolean> => {
        if (!inspectionId || !(await DeleteInspection(inspectionId))) return false;
        unsavedChanges.allowLeaving();
        Toast.Success("Inspection deleted.");
        if (router.canGoBack()) router.back();
        else if (vehicleId) router.replace(AsHref(Links.vehicle(vehicleId)));
        return true;
    };

    /**
     * Prints or shares the inspection as it is on screen.
     * @param action Print, or share a PDF.
     * @param includePhotos Include the photos.
     */
    const print = async (action: PrintAction, includePhotos: boolean) => {
        if (!vehicle) return;
        const inspection = toInspection();
        const odometer =
            inspection.odometer !== null && !Number.isNaN(inspection.odometer)
                ? inspection.odometer
                : null;
        const items = WithFollowUps(inspection, settings);
        const html = await InspectionReport(
            vehicle,
            { ...inspection, odometer, items },
            settings.distanceUnit,
            includePhotos
        );
        await PrintPage(html, `${VehicleName(vehicle)} inspection ${form.inspectionDate}`, action);
    };

    return {
        vehicle,
        form,
        loading,
        saving,
        notFound,
        unsavedChanges,
        isNew: !inspectionId,
        settings,
        refreshResolved,
        setField,
        setItem,
        setStatus,
        addItem,
        removeItem,
        markRestGood,
        addPhotos,
        removePhoto,
        save,
        deleteInspection,
        print,
    };
};
