import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Attachment } from "../Models/Attachment";
import type { Vehicle } from "../Models/Vehicle";
import { CurrencyInput, NumberInput, ParseCurrency, ParseWholeNumber, Today } from "../Lib/Format";
import { Limits } from "../Lib/Limits";
import { AddAttachments } from "../Lib/Attachments";
import type { AttachmentSource } from "../Lib/Attachments";
import { DeletePhotoFiles } from "../Lib/Photos";
import { PrintPage } from "../Lib/Print";
import type { PrintAction } from "../Lib/Print";
import { MaintenanceReport } from "../Lib/Reports";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { VehicleName } from "../Lib/VehicleRules";
import {
    DeleteMaintenance,
    GetMaintenanceRecord,
    SaveMaintenance,
} from "../Services/MaintenanceServices";
import { GetInspectionItem } from "../Services/InspectionServices";
import { GetVehicle } from "../Services/VehicleServices";
import { useUnsavedChanges } from "./UseUnsavedChanges";

/** The record as typed: numbers are kept as text until saved. */
export type MaintenanceForm = {
    title: string;
    category: string;
    serviceDate: string;
    odometer: string;
    cost: string;
    shop: string;
    notes: string;
    attachments: Attachment[];
};

const EMPTY: MaintenanceForm = {
    title: "",
    category: "",
    serviceDate: Today(),
    odometer: "",
    cost: "",
    shop: "",
    notes: "",
    attachments: [],
};

/**
 * The maintenance record screen: one record's details and receipts, new or existing.
 * @param vehicleId The vehicle.
 * @param recordId The record, or null for a new one.
 * @param repairedItemId For a new record, the yellow or red inspection item it fixes.
 * @returns The form, loading state, and actions.
 */
export const useMaintenanceEditor = (
    vehicleId: number | null,
    recordId: number | null,
    repairedItemId: number | null = null
) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [form, setForm] = useState<MaintenanceForm>(EMPTY);
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [initial, setInitial] = useState<string | null>(null);
    const [notFound, setNotFound] = useState<boolean>(false);
    // Photos and files added since the screen opened and not saved yet; removing one deletes its file.
    const unsaved = useRef<Set<string>>(new Set());

    const unsavedChanges = useUnsavedChanges(initial !== null && JSON.stringify(form) !== initial);

    /**
     * Starts the form off; anything different from this counts as unsaved.
     * @param start The form as loaded.
     */
    const begin = (start: MaintenanceForm) => {
        setForm(start);
        setInitial(JSON.stringify(start));
    };

    /**
     * Reads the vehicle and, for an existing record, the record.
     */
    const load = useCallback(async () => {
        if (!vehicleId) {
            setNotFound(true);
            setLoading(false);
            return;
        }
        const found = await GetVehicle(vehicleId);
        setVehicle(found);
        if (!recordId) {
            const item = repairedItemId ? await GetInspectionItem(repairedItemId, vehicleId) : null;
            begin({
                ...EMPTY,
                title: item?.name ?? "",
                notes: item?.notes ?? "",
                serviceDate: Today(),
                odometer: NumberInput(found?.odometer),
            });
            setNotFound(!found);
            setLoading(false);
            return;
        }
        const record = await GetMaintenanceRecord(recordId);
        if (!record || record.vehicleId !== vehicleId) {
            setNotFound(true);
        } else {
            begin({
                title: record.title ?? "",
                category: record.category ?? "",
                serviceDate: record.serviceDate ?? Today(),
                odometer: NumberInput(record.odometer),
                cost: CurrencyInput(record.costCents),
                shop: record.shop ?? "",
                notes: record.notes ?? "",
                attachments: record.attachments ?? [],
            });
        }
        setLoading(false);
    }, [vehicleId, recordId, repairedItemId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Changes one field.
     * @param field The field.
     * @param value Its new value.
     */
    const setField = <K extends keyof MaintenanceForm>(field: K, value: MaintenanceForm[K]) =>
        setForm((current) => ({ ...current, [field]: value }));

    /**
     * Adds receipts from the camera, library or files.
     * @param source Camera, library or files.
     */
    const addAttachments = async (source: AttachmentSource) => {
        const added = await AddAttachments(source, Limits.attachments - form.attachments.length);
        added.forEach((attachment) => unsaved.current.add(attachment.fileName!));
        if (added.length)
            setForm((current) => ({
                ...current,
                attachments: [...current.attachments, ...added],
            }));
    };

    /**
     * Takes a receipt off the record; a saved one's file goes when the record is saved.
     * @param attachment The photo or file.
     */
    const removeAttachment = (attachment: Attachment) => {
        if (attachment.fileName && unsaved.current.has(attachment.fileName)) {
            unsaved.current.delete(attachment.fileName);
            DeletePhotoFiles([attachment.fileName]);
        }
        setForm((current) => ({
            ...current,
            attachments: current.attachments.filter((a) => a.fileName !== attachment.fileName),
        }));
    };

    /**
     * Saves the record and goes back.
     * @returns True when it was saved.
     */
    const save = async (): Promise<boolean> => {
        if (!vehicleId) return false;
        const odometer = ParseWholeNumber(form.odometer);
        const costCents = ParseCurrency(form.cost);
        setSaving(true);
        const saved = await SaveMaintenance(
            {
                id: recordId ?? undefined,
                vehicleId,
                title: form.title,
                category: form.category,
                serviceDate: form.serviceDate,
                odometer,
                costCents,
                shop: form.shop,
                notes: form.notes,
                attachments: form.attachments,
            },
            recordId ? null : repairedItemId
        );
        setSaving(false);
        if (!saved) return false;
        unsaved.current.clear();
        unsavedChanges.allowLeaving();
        Toast.Success(recordId ? "Record saved." : "Maintenance logged.");
        if (router.canGoBack()) router.back();
        else router.replace(AsHref(Links.vehicle(vehicleId)));
        return true;
    };

    /**
     * Deletes the record and goes back.
     * @returns True when it was deleted.
     */
    const deleteRecord = async (): Promise<boolean> => {
        if (!recordId || !(await DeleteMaintenance(recordId))) return false;
        unsavedChanges.allowLeaving();
        Toast.Success("Record deleted.");
        if (router.canGoBack()) router.back();
        else if (vehicleId) router.replace(AsHref(Links.vehicle(vehicleId)));
        return true;
    };

    /**
     * Prints or shares this record as it is on screen.
     * @param action Print, or share a PDF.
     * @param includePhotos Include the receipts.
     */
    const print = async (action: PrintAction, includePhotos: boolean) => {
        if (!vehicle) return;
        const record = {
            title: form.title || "Maintenance",
            category: form.category,
            serviceDate: form.serviceDate,
            odometer: ParseWholeNumber(form.odometer) || null,
            costCents: ParseCurrency(form.cost) || null,
            shop: form.shop,
            notes: form.notes,
            attachments: form.attachments,
        };
        const html = await MaintenanceReport(
            vehicle,
            [record],
            settings.distanceUnit,
            includePhotos
        );
        await PrintPage(
            html,
            `${VehicleName(vehicle)} ${record.title} ${record.serviceDate}`,
            action
        );
    };

    return {
        vehicle,
        form,
        loading,
        saving,
        notFound,
        unsavedChanges,
        isNew: !recordId,
        settings,
        setField,
        addAttachments,
        removeAttachment,
        save,
        deleteRecord,
        print,
    };
};
