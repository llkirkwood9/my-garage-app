import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { DistanceUnit } from "../Models/Settings";
import { CurrencyInput, NumberInput } from "./Format";
import { ServiceNames } from "./MaintenanceRules";

/**
 * Makes typed text safe for a cell. Spreadsheets run text that starts like a formula, so that gets
 * an apostrophe in front.
 * @param text The text.
 * @returns The quoted cell.
 */
const TextCell = (text?: string | null): string => {
    const value = text ?? "";
    const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
};

/**
 * A record as one row per service. A title of its own goes before each name, and the notes on the
 * first row only.
 * @param record The record.
 * @returns The rows, as records.
 */
const ServiceRows = (record: MaintenanceRecord): MaintenanceRecord[] => {
    const items = record.items ?? [];
    if (items.length === 0) return [record];
    const titled = record.title !== ServiceNames(items);
    return items.map((item, index) => ({
        ...record,
        title: titled ? `${record.title}: ${item.name}` : item.name,
        category: item.category,
        costCents: item.costCents,
        notes: index === 0 ? record.notes : "",
    }));
};

/**
 * A maintenance history as a spreadsheet file, with a row for each service so that costs add up.
 * @param records The records.
 * @param unit Miles or kilometres.
 * @returns The CSV. It starts with a byte order mark, without which Excel garbles accents.
 */
export const MaintenanceCsv = (records: MaintenanceRecord[], unit: DistanceUnit): string => {
    const header = ["Date", "Service", "Category", `Odometer (${unit})`, "Cost", "Shop", "Notes"];
    const rows = records
        .flatMap(ServiceRows)
        .map((record) => [
            record.serviceDate ?? "",
            TextCell(record.title),
            TextCell(record.category),
            NumberInput(record.odometer),
            CurrencyInput(record.costCents),
            TextCell(record.shop),
            TextCell(record.notes),
        ]);
    return `\uFEFF${[header, ...rows].map((row) => row.join(",")).join("\r\n")}\r\n`;
};
