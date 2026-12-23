import type { MaintenanceItem, MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { DistanceUnit } from "../Models/Settings";
import { FormatDistance, FormatShortDate, FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ValidOdometer } from "./VehicleRules";

/** The categories offered for a record; anything else typed is kept as "Other". */
export const MAINTENANCE_CATEGORIES = [
    "Oil change",
    "Tires",
    "Brakes",
    "Fluids",
    "Filters",
    "Battery",
    "Electrical",
    "Engine",
    "Transmission",
    "Suspension",
    "Body",
    "Inspection",
    "Registration",
    "Other",
];

/**
 * The categories to pick from, with a record's own if it isn't one of them.
 * @param current The category picked now.
 * @returns The options.
 */
export const CategoryOptions = (current: string): { value: string; label: string }[] => [
    { value: "", label: "None" },
    ...(current && !MAINTENANCE_CATEGORIES.includes(current)
        ? [...MAINTENANCE_CATEGORIES, current]
        : MAINTENANCE_CATEGORIES
    ).map((category) => ({ value: category, label: category })),
];

/**
 * The services' names in a line, to stand in for a title.
 * @param items The services.
 * @returns The names, cut to a title's length.
 */
export const ServiceNames = (items: MaintenanceItem[]): string => {
    const names = items
        .map((item) => item.name.trim())
        .filter(Boolean)
        .join(", ");
    return names.length > Limits.title ? `${names.slice(0, Limits.title - 3)}...` : names;
};

/**
 * Puts a record's services in order for saving: blank ones go, a single one becomes the record
 * itself, and several give it their total and, without a title, their names.
 * @param record The record as entered.
 * @returns The record to check and save.
 */
export const SettleServices = (record: MaintenanceRecord): MaintenanceRecord => {
    const items = (record.items ?? []).filter(
        (item) => item.name.trim() || (item.costCents !== null && item.costCents !== undefined)
    );
    const title = record.title?.trim();
    if (items.length === 0) return { ...record, items };
    if (items.length === 1) {
        const [{ name, category, costCents }] = items;
        return { ...record, title: title || name, category, costCents, items: [] };
    }
    const priced = items.some((item) => item.costCents !== null && item.costCents !== undefined);
    return {
        ...record,
        title: title || ServiceNames(items),
        category: "",
        costCents: priced ? TotalCost(items) : null,
        items,
    };
};

/**
 * A record's category, or each different one of its services.
 * @param record The record.
 * @returns The categories, or empty when it has none.
 */
export const CategoryText = (record: MaintenanceRecord): string =>
    record.items?.length
        ? [...new Set(record.items.map((item) => item.category).filter(Boolean))].join(", ")
        : (record.category ?? "");

/**
 * Whether a record's warranty still covers it: until its date or its reading, whichever is first.
 * @param record The record.
 * @param odometer The vehicle's odometer.
 * @param today Today's yyyy-mm-dd.
 * @returns True when it's under warranty.
 */
export const UnderWarranty = (
    record: MaintenanceRecord,
    odometer: number | null | undefined,
    today: string = Today()
): boolean => {
    const { warrantyDate: date, warrantyOdometer: reading } = record;
    const limited = typeof reading === "number";
    if (!date && !limited) return false;
    return !(date && date < today) && !(limited && (odometer ?? 0) >= reading);
};

/**
 * When a warranty runs out, for people: "Dec 22, 2028 or 60,000 mi".
 * @param record The record.
 * @param unit Miles or kilometres.
 * @returns The text, or empty when there is no warranty.
 */
export const WarrantyText = (record: MaintenanceRecord, unit: DistanceUnit): string =>
    [FormatShortDate(record.warrantyDate), FormatDistance(record.warrantyOdometer, unit)]
        .filter(Boolean)
        .join(" or ");

/**
 * Whether a cost is blank or an amount that can be stored.
 * @param cost Cents.
 * @returns True when it's fine.
 */
const ValidCost = (cost?: number | null): boolean =>
    cost === null ||
    cost === undefined ||
    (Number.isInteger(cost) && cost >= 0 && cost <= Limits.costCents);

/**
 * Checks a maintenance record before it is saved.
 * @param record The record.
 * @returns The problem, or null when it is fine.
 */
export const ValidateMaintenance = (record: MaintenanceRecord): string | null => {
    if (!record.title?.trim()) return "Say what was done.";
    if (record.title.length > Limits.title) return "The title is too long.";
    if (!FromDateValue(record.serviceDate)) return "Pick the date it was done.";
    if ((record.serviceDate ?? "") > Today()) return "The service date can't be in the future.";
    if (
        record.odometer !== null &&
        record.odometer !== undefined &&
        !ValidOdometer(record.odometer)
    )
        return "Enter the odometer as a whole number.";
    const items = record.items ?? [];
    if (!ValidCost(record.costCents) || items.some((item) => !ValidCost(item.costCents)))
        return "Enter the cost as an amount, like 49.99.";
    if (items.length > Limits.services)
        return `A record can have at most ${Limits.services} services.`;
    if (items.some((item) => !item.name.trim())) return "Name each service.";
    if (items.some((item) => item.name.length > Limits.title))
        return "A service's name is too long.";
    if (record.warrantyDate && !FromDateValue(record.warrantyDate))
        return "Pick a valid warranty date.";
    if (record.warrantyDate && record.warrantyDate < record.serviceDate!)
        return "The warranty ends before the service date.";
    if (typeof record.warrantyOdometer === "number" && !ValidOdometer(record.warrantyOdometer))
        return "Enter the warranty odometer as a whole number.";
    if ((record.shop ?? "").length > Limits.shop) return "The shop name is too long.";
    if ((record.notes ?? "").length > Limits.notes) return "The notes are too long.";
    if ((record.attachments ?? []).length > Limits.attachments)
        return `A record can have at most ${Limits.attachments} receipts.`;
    return null;
};

/**
 * The records matching a search of their service, category, shop and notes.
 * @param records The records.
 * @param search What was typed; blank matches everything.
 * @returns The matches, in the same order.
 */
export const SearchMaintenance = (
    records: MaintenanceRecord[],
    search: string
): MaintenanceRecord[] => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return records.filter((record) => {
        const services = (record.items ?? []).map((item) => item.name);
        const text = [record.title, CategoryText(record), record.shop, record.notes, ...services]
            .join(" ")
            .toLowerCase();
        return words.every((word) => text.includes(word));
    });
};

/**
 * The total spent on a list of maintenance records or other costs.
 * @param records The records.
 * @returns Cents.
 */
export const TotalCost = (records: { costCents?: number | null }[]): number =>
    records.reduce((sum, record) => sum + (record.costCents ?? 0), 0);
