import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import { FromDateValue, Today } from "./Format";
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
    const cost = record.costCents;
    if (
        cost !== null &&
        cost !== undefined &&
        (!Number.isInteger(cost) || cost < 0 || cost > Limits.costCents)
    )
        return "Enter the cost as an amount, like 49.99.";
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
        const text = [record.title, record.category, record.shop, record.notes]
            .join(" ")
            .toLowerCase();
        return words.every((word) => text.includes(word));
    });
};

/**
 * The total spent on a list of maintenance records or fill-ups.
 * @param records The records.
 * @returns Cents.
 */
export const TotalCost = (records: { costCents?: number | null }[]): number =>
    records.reduce((sum, record) => sum + (record.costCents ?? 0), 0);
