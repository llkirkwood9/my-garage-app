import type { DistanceUnit } from "../Models/Settings";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * A local date as yyyy-mm-dd, the way the app stores plain dates.
 * @param date The date.
 * @returns The date's value.
 */
export const ToDateValue = (date: Date): string =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/**
 * Reads a yyyy-mm-dd value as midnight local time.
 * @param value The stored date.
 * @returns The date, or null when blank or malformed.
 */
export const FromDateValue = (value?: string | null): Date | null => {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
};

/**
 * Today, as yyyy-mm-dd.
 * @returns Today's value.
 */
export const Today = (): string => ToDateValue(new Date());

/**
 * Moves a plain date by whole days.
 * @param value yyyy-mm-dd.
 * @param days Days to add; negative goes back.
 * @returns The new yyyy-mm-dd.
 */
export const AddDays = (value: string, days: number): string => {
    const date = FromDateValue(value) ?? new Date();
    date.setDate(date.getDate() + days);
    return ToDateValue(date);
};

/**
 * Moves a plain date by whole months, keeping to the month's last day (Jan 31 + 1 = Feb 28).
 * @param value yyyy-mm-dd.
 * @param months Months to add.
 * @returns The new yyyy-mm-dd.
 */
export const AddMonths = (value: string, months: number): string => {
    const date = FromDateValue(value) ?? new Date();
    const day = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + months);
    const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(day, last));
    return ToDateValue(date);
};

/**
 * Whole days from one plain date to another.
 * @param from yyyy-mm-dd.
 * @param to yyyy-mm-dd.
 * @returns Days; negative when `to` is earlier.
 */
export const DaysBetween = (from: string, to: string): number => {
    const a = FromDateValue(from);
    const b = FromDateValue(to);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86_400_000);
};

/**
 * A plain date for people: "Dec 14, 2026".
 * @param value yyyy-mm-dd.
 * @returns The date, or an empty string when there is none.
 */
export const FormatShortDate = (value?: string | null): string => {
    const date = FromDateValue(value);
    if (!date) return "";
    return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
};

/**
 * How far off a date is, in words: "today", "in 3 days", "5 days ago".
 * @param value yyyy-mm-dd.
 * @param today Today's yyyy-mm-dd.
 * @returns The distance in words.
 */
export const FormatRelativeDays = (value: string, today: string = Today()): string => {
    const days = DaysBetween(today, value);
    if (days === 0) return "today";
    if (days === 1) return "tomorrow";
    if (days === -1) return "yesterday";
    return days > 0 ? `in ${days} days` : `${-days} days ago`;
};

/**
 * Cents as dollars: "$1,234.50".
 * @param cents The amount.
 * @returns The amount, or an empty string when there is none.
 */
export const FormatCurrency = (cents?: number | null): string => {
    if (cents === null || cents === undefined) return "";
    return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
};

/**
 * Reads typed money ("12", "12.5", "$1,200.00") as cents.
 * @param text What was typed.
 * @returns Cents, null when blank, or NaN when it isn't a number.
 */
export const ParseCurrency = (text: string): number | null => {
    const cleaned = text.replace(/[$,\s]/g, "");
    if (!cleaned) return null;
    if (!/^\d*(\.\d{0,2})?$/.test(cleaned)) return NaN;
    return Math.round(Number(cleaned) * 100);
};

/**
 * Cents as the text an amount field starts with: "12.50".
 * @param cents The amount.
 * @returns The text, or empty when there is none.
 */
export const CurrencyInput = (cents?: number | null): string =>
    cents === null || cents === undefined ? "" : (cents / 100).toFixed(2);

/**
 * Reads a typed whole number ("120,500") such as an odometer reading.
 * @param text What was typed.
 * @returns The number, null when blank, or NaN when it isn't a whole number.
 */
export const ParseWholeNumber = (text: string): number | null => {
    const cleaned = text.replace(/[,\s]/g, "");
    if (!cleaned) return null;
    if (!/^\d+$/.test(cleaned)) return NaN;
    return Number(cleaned);
};

/**
 * A whole number as the text a field starts with.
 * @param value The number.
 * @returns The text, or empty when there is none.
 */
export const NumberInput = (value?: number | null): string =>
    value === null || value === undefined ? "" : String(value);

/**
 * An odometer reading with its unit: "120,500 mi".
 * @param value The reading.
 * @param unit Miles or kilometres.
 * @returns The reading, or an empty string when there is none.
 */
export const FormatDistance = (value: number | null | undefined, unit: DistanceUnit): string =>
    value === null || value === undefined ? "" : `${value.toLocaleString("en-US")} ${unit}`;

/**
 * An hour of the day for people: "9:00 AM".
 * @param hour 0-23.
 * @returns The time.
 */
export const FormatHour = (hour: number): string => {
    const suffix = hour < 12 ? "AM" : "PM";
    const twelve = hour % 12 === 0 ? 12 : hour % 12;
    return `${twelve}:00 ${suffix}`;
};

/**
 * A month for people: "Dec 2026".
 * @param month yyyy-mm.
 * @returns The formatted month.
 */
export const FormatMonth = (month: string): string =>
    (FromDateValue(`${month}-01`) ?? new Date()).toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
    });
