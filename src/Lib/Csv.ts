import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { DistanceUnit } from "../Models/Settings";
import { CurrencyInput, NumberInput } from "./Format";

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
 * A maintenance history as a spreadsheet file.
 * @param records The records.
 * @param unit Miles or kilometres.
 * @returns The CSV. It starts with a byte order mark, without which Excel garbles accents.
 */
export const MaintenanceCsv = (records: MaintenanceRecord[], unit: DistanceUnit): string => {
    const header = ["Date", "Service", "Category", `Odometer (${unit})`, "Cost", "Shop", "Notes"];
    const rows = records.map((record) => [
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
