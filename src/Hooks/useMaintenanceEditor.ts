import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Attachment } from "../Models/Attachment";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { Vehicle } from "../Models/Vehicle";
import {
    AddMonths,
    CurrencyInput,
    NumberInput,
    ParseCurrency,
    ParseWholeNumber,
    Today,
} from "../Lib/Format";
import { ServiceNames, SettleServices } from "../Lib/MaintenanceRules";
import { Limits } from "../Lib/Limits";
import { AddAttachments } from "../Lib/Attachments";
import type { AttachmentSource } from "../Lib/Attachments";
import { DeletePhotoFiles } from "../Lib/Photos";
import { PrintPage } from "../Lib/Print";
import type { PrintAction } from "../Lib/Print";
import { MaintenanceReport } from "../Lib/Reports";
import { AsHref, Links } from "../Lib/Screens";
import { Rejected } from "../Lib/CallDb";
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

/** One of several services as typed. */
export type ServiceForm = {
    name: string;
    category: string;
    cost: string;
};

/** The record as typed: numbers are kept as text until saved. */
export type MaintenanceForm = {
    title: string;
    category: string;
    serviceDate: string;
    odometer: string;
    cost: string;
    shop: string;
    notes: string;
    /** The services when there are several; empty for one, which is the record itself. */
    items: ServiceForm[];
    warranty: boolean;
    /** Whether the warranty has a last day. */
    warrantyByDate: boolean;
    warrantyDate: string;
    warrantyOdometer: string;
    attachments: Attachment[];
};

/** How long a new warranty is until it's changed. */
const WARRANTY_MONTHS = 12;

const EMPTY: MaintenanceForm = {
    title: "",
    category: "",
    serviceDate: Today(),
    odometer: "",
    cost: "",
    shop: "",
    notes: "",
    items: [],
    warranty: false,
    warrantyByDate: true,
    warrantyDate: AddMonths(Today(), WARRANTY_MONTHS),
    warrantyOdometer: "",
    attachments: [],
};

/**
 * The form as a record. Amounts that aren't numbers stay NaN, which checking refuses.
 * @param form The form.
 * @returns The record, without its ids.
 */
const ToRecord = (form: MaintenanceForm): MaintenanceRecord => ({
    title: form.title,
    category: form.category,
    serviceDate: form.serviceDate,
    odometer: ParseWholeNumber(form.odometer),
    costCents: ParseCurrency(form.cost),
    items: form.items.map(({ name, category, cost }) => ({
        name,
        category,
        costCents: ParseCurrency(cost),
    })),
    warrantyDate: form.warranty && form.warrantyByDate ? form.warrantyDate : null,
    warrantyOdometer: form.warranty ? ParseWholeNumber(form.warrantyOdometer) : null,
    shop: form.shop,
    notes: form.notes,
    attachments: form.attachments,
});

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
            const items = record.items ?? [];
            const warranty = Boolean(record.warrantyDate || record.warrantyOdometer);
            begin({
                // One made from the services' names is made again when they change.
                title: items.length && record.title === ServiceNames(items) ? "" : record.title!,
                category: record.category ?? "",
                serviceDate: record.serviceDate ?? Today(),
                odometer: NumberInput(record.odometer),
                cost: CurrencyInput(record.costCents),
                shop: record.shop ?? "",
                notes: record.notes ?? "",
                items: items.map((item) => ({
                    name: item.name,
                    category: item.category ?? "",
                    cost: CurrencyInput(item.costCents),
                })),
                warranty,
                warrantyByDate: !warranty || Boolean(record.warrantyDate),
                warrantyDate:
                    record.warrantyDate ??
                    AddMonths(record.serviceDate ?? Today(), WARRANTY_MONTHS),
                warrantyOdometer: NumberInput(record.warrantyOdometer),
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
     * Adds a service. The first time, what is there already becomes the first of two.
     */
    const addService = () =>
        setForm((current) => {
            const blank = { name: "", category: "", cost: "" };
            if (current.items.length) return { ...current, items: [...current.items, blank] };
            const { title, category, cost } = current;
            return {
                ...current,
                title: "",
                category: "",
                cost: "",
                items: [{ name: title, category, cost }, blank],
            };
        });

    /**
     * Changes one of the services.
     * @param index Which one.
     * @param changes What changed.
     */
    const changeService = (index: number, changes: Partial<ServiceForm>) =>
        setForm((current) => ({
            ...current,
            items: current.items.map((item, i) => (i === index ? { ...item, ...changes } : item)),
        }));

    /**
     * Takes a service off. When one is left, it becomes the record itself again.
     * @param index Which one.
     */
    const removeService = (index: number) =>
        setForm((current) => {
            const items = current.items.filter((_, i) => i !== index);
            if (items.length > 1) return { ...current, items };
            const [{ name, category, cost }] = items;
            return { ...current, title: current.title || name, category, cost, items: [] };
        });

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
        const record = ToRecord(form);
        if (form.warranty && !record.warrantyDate && record.warrantyOdometer === null) {
            Rejected("Give the warranty an end date or odometer.");
            return false;
        }
        setSaving(true);
        const saved = await SaveMaintenance(
            { ...record, id: recordId ?? undefined, vehicleId },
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
        const typed = SettleServices(ToRecord(form));
        const record = {
            ...typed,
            title: typed.title || "Maintenance",
            // Half-typed numbers are left out rather than printed as errors.
            odometer: typed.odometer || null,
            costCents: typed.costCents || null,
            warrantyOdometer: typed.warrantyOdometer || null,
            items: typed.items?.map((item) => ({ ...item, costCents: item.costCents || null })),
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
        addService,
        changeService,
        removeService,
        addAttachments,
        removeAttachment,
        save,
        deleteRecord,
        print,
    };
};
