import type { FuelLog } from "../Models/FuelLog";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import { AddMonths, Today } from "./Format";

/** The stretch of time costs are added up over. */
export type CostPeriod = "12months" | "year" | "all";

export type CategoryCost = {
    category: string;
    costCents: number;
};

/**
 * The day a period starts.
 * @param period The period.
 * @param today Today's yyyy-mm-dd.
 * @returns yyyy-mm-dd; empty for all time, which sorts before every date.
 */
export const PeriodStart = (period: CostPeriod, today: string = Today()): string => {
    if (period === "all") return "";
    return period === "year" ? `${today.slice(0, 4)}-01-01` : AddMonths(today, -12);
};

/**
 * What was spent on each maintenance category, and on fuel, since a date.
 * @param records The maintenance records.
 * @param fuel The fill-ups.
 * @param from The first day counted, yyyy-mm-dd.
 * @returns The categories anything was spent on, dearest first.
 */
export const CostsByCategory = (
    records: MaintenanceRecord[],
    fuel: FuelLog[],
    from: string
): CategoryCost[] => {
    const totals = new Map<string, number>();
    const add = (category: string, costCents?: number | null) => {
        if (costCents) totals.set(category, (totals.get(category) ?? 0) + costCents);
    };
    for (const record of records)
        if ((record.serviceDate ?? "") >= from) add(record.category || "Other", record.costCents);
    for (const log of fuel) if ((log.fillDate ?? "") >= from) add("Fuel", log.costCents);
    return [...totals]
        .map(([category, costCents]) => ({ category, costCents }))
        .sort((a, b) => b.costCents - a.costCents);
};
