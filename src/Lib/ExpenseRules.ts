import type { Expense } from "../Models/Expense";
import { AddMonths, FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";

export const EXPENSE_CATEGORIES = [
    "Insurance",
    "Registration",
    "Loan payment",
    "Parking",
    "Tolls",
    "Car wash",
    "Taxes & fees",
    "Accessories",
    "Other",
];

/** How often an expense can repeat. */
export const EXPENSE_REPEATS: { value: number | null; label: string }[] = [
    { value: null, label: "Doesn't repeat" },
    { value: 1, label: "Every month" },
    { value: 3, label: "Every 3 months" },
    { value: 6, label: "Every 6 months" },
    { value: 12, label: "Every year" },
];

/**
 * Every day an expense has been paid.
 * @param expense The expense.
 * @param until The last day counted, yyyy-mm-dd.
 * @returns The days, oldest first.
 */
export const PaymentDates = (expense: Expense, until: string = Today()): string[] => {
    const start = expense.expenseDate;
    if (!start) return [];
    if (!expense.repeatMonths) return start <= until ? [start] : [];
    const last = expense.endDate && expense.endDate < until ? expense.endDate : until;
    const dates: string[] = [];
    // Counted from the first day each time, so one on the 31st doesn't drift to the 28th.
    for (let date = start, n = 1; date <= last; n++) {
        dates.push(date);
        date = AddMonths(start, n * expense.repeatMonths);
    }
    return dates;
};

/**
 * Checks an expense before it is saved.
 * @param expense The expense.
 * @returns The problem, or null when it is fine.
 */
export const ValidateExpense = (expense: Expense): string | null => {
    if (!expense.category) return "Pick a category.";
    if ((expense.title ?? "").length > Limits.title) return "The description is too long.";
    if (!FromDateValue(expense.expenseDate)) return "Pick the date.";
    if ((expense.expenseDate ?? "") > Today()) return "The date can't be in the future.";
    const cost = expense.costCents;
    if (!cost || !Number.isInteger(cost) || cost < 0 || cost > Limits.costCents)
        return "Enter the amount, like 49.99.";
    const months = expense.repeatMonths;
    if (months && (!Number.isInteger(months) || months < 1 || months > Limits.months))
        return `Repeat every 1 to ${Limits.months} months.`;
    if (expense.endDate && !FromDateValue(expense.endDate)) return "Pick a valid end date.";
    if (expense.endDate && expense.endDate < expense.expenseDate!)
        return "The end date is before the first payment.";
    return null;
};
