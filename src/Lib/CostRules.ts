import type { Expense } from "../Models/Expense";
import type { FuelLog } from "../Models/FuelLog";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { DistanceUnit } from "../Models/Settings";
import type { Vehicle } from "../Models/Vehicle";
import { PaymentDates } from "./ExpenseRules";
import { AddMonths, FormatCurrency, Today } from "./Format";
import type { Reading } from "./MileageRules";

/** The stretch of time costs are added up over. */
export type CostPeriod = "12months" | "year" | "all";

/** Money spent on one thing on one day. */
export type Cost = {
    /** yyyy-mm-dd. */
    date: string;
    category: string;
    costCents: number;
};

export type CategoryCost = {
    category: string;
    costCents: number;
};

export type MonthCost = {
    /** yyyy-mm. */
    month: string;
    costCents: number;
};

/** Less driving than this makes a cost per mile meaningless. */
const MIN_DISTANCE = 100;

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
 * The last day a vehicle's repeating expenses count: today, or when it was sold or put away.
 * @param vehicle The vehicle.
 * @returns yyyy-mm-dd.
 */
export const CostsUntil = (vehicle: Vehicle | null): string =>
    vehicle?.saleDate ?? vehicle?.archivedAt ?? Today();

/**
 * Everything spent on a vehicle, one entry per service, fill-up and payment.
 * @param records The maintenance records.
 * @param fuel The fill-ups.
 * @param expenses The other expenses.
 * @param until The last day repeating expenses count, yyyy-mm-dd: today, or when it was sold.
 * @returns The costs, in no particular order.
 */
export const AllCosts = (
    records: MaintenanceRecord[],
    fuel: FuelLog[],
    expenses: Expense[],
    until: string = Today()
): Cost[] => {
    const costs: Cost[] = [];
    const add = (date?: string, category?: string, costCents?: number | null) => {
        if (date && costCents) costs.push({ date, category: category || "Other", costCents });
    };
    for (const record of records) {
        if (record.items?.length)
            for (const item of record.items) add(record.serviceDate, item.category, item.costCents);
        else add(record.serviceDate, record.category, record.costCents);
    }
    for (const log of fuel) add(log.fillDate, "Fuel", log.costCents);
    for (const expense of expenses)
        for (const date of PaymentDates(expense, until))
            add(date, expense.category, expense.costCents);
    return costs;
};

/**
 * What was spent on each category since a date.
 * @param costs The costs.
 * @param from The first day counted, yyyy-mm-dd.
 * @returns The categories anything was spent on, dearest first.
 */
export const CostsByCategory = (costs: Cost[], from: string): CategoryCost[] => {
    const totals = new Map<string, number>();
    for (const { date, category, costCents } of costs)
        if (date >= from) totals.set(category, (totals.get(category) ?? 0) + costCents);
    return [...totals]
        .map(([category, costCents]) => ({ category, costCents }))
        .sort((a, b) => b.costCents - a.costCents);
};

/**
 * What was spent each month: this year's months so far, or the last twelve.
 * @param costs The costs.
 * @param period The period.
 * @param today Today's yyyy-mm-dd.
 * @returns Every month in order, with 0 where nothing was spent.
 */
export const CostsByMonth = (
    costs: Cost[],
    period: CostPeriod,
    today: string = Today()
): MonthCost[] => {
    const first = `${today.slice(0, 7)}-01`;
    const count = period === "year" ? Number(today.slice(5, 7)) : 12;
    return Array.from({ length: count }, (_, index) => {
        const month = AddMonths(first, index - count + 1).slice(0, 7);
        return {
            month,
            costCents: costs
                .filter((cost) => cost.date.startsWith(month))
                .reduce((sum, cost) => sum + cost.costCents, 0),
        };
    });
};

/**
 * What each mile or kilometre cost, for people: "$0.42 / mi".
 * @param costCents What was spent since the date.
 * @param readings The vehicle's dated readings.
 * @param odometer The vehicle's odometer; a reading above it was a mistake.
 * @param from The first day counted, yyyy-mm-dd.
 * @param unit Miles or kilometres.
 * @returns The rate, or empty when too little driving was logged.
 */
export const CostPerDistance = (
    costCents: number,
    readings: Reading[],
    odometer: number | null | undefined,
    from: string,
    unit: DistanceUnit
): string => {
    const known = readings
        .filter((r) => r.date >= from && r.odometer <= (odometer ?? 0))
        .map((r) => r.odometer);
    const distance = known.length ? Math.max(...known) - Math.min(...known) : 0;
    if (distance < MIN_DISTANCE || costCents <= 0) return "";
    return `${FormatCurrency(Math.round(costCents / distance))} / ${unit}`;
};
