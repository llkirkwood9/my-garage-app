import { AddDays, AddMonths, DaysBetween, Today } from "./Format";

/** An odometer reading and the day it was taken. */
export type Reading = {
    /** yyyy-mm-dd. */
    date: string;
    odometer: number;
};

/** Readings closer together than this say too little about how much a vehicle is driven. */
const MIN_DAYS = 14;

/** How far back driving counts, and how old the latest reading may be to estimate from. */
const YEAR_DAYS = 365;

/** Estimates further off than this are too vague to show. */
const MAX_DAYS = 5 * YEAR_DAYS;

/** How many months of odometer prompts are scheduled ahead, in case the app isn't opened. */
const NUDGES = 3;

/**
 * Estimates when a vehicle reaches an odometer reading, from how much it was driven over the year
 * up to its latest reading.
 * @param due The reading to reach.
 * @param readings The vehicle's dated readings, in any order.
 * @param odometer The vehicle's odometer. A dated reading above it was a mistake since corrected.
 * @param today Today's yyyy-mm-dd.
 * @returns yyyy-mm-dd, in the past when it was probably reached already; null when there isn't
 * enough to go on, or it has been reached.
 */
export const EstimateDate = (
    due: number,
    readings: Reading[],
    odometer: number | null | undefined,
    today: string = Today()
): string | null => {
    if (odometer === null || odometer === undefined || odometer >= due) return null;
    const known = readings
        .filter((r) => r.odometer <= odometer && r.date <= today)
        .sort((a, b) => a.date.localeCompare(b.date) || a.odometer - b.odometer);
    const latest = known.at(-1);
    if (!latest || DaysBetween(latest.date, today) > YEAR_DAYS) return null;
    const first = known.find((r) => DaysBetween(r.date, latest.date) <= YEAR_DAYS)!;
    const days = DaysBetween(first.date, latest.date);
    const perDay = (latest.odometer - first.odometer) / days;
    if (days < MIN_DAYS || perDay <= 0) return null;

    // The odometer can be ahead of the latest dated reading; then today is the surer start.
    const fromLatest = Math.ceil((due - latest.odometer) / perDay);
    const fromToday = DaysBetween(latest.date, today) + Math.ceil((due - odometer) / perDay);
    const wait = Math.min(fromLatest, fromToday);
    return wait > MAX_DAYS ? null : AddDays(latest.date, wait);
};

/**
 * When to ask for a new odometer reading: monthly, counted from the latest one.
 * @param latest yyyy-mm-dd of the latest reading.
 * @param today Today's yyyy-mm-dd.
 * @returns The next few dates, today at the earliest.
 */
export const NudgeDates = (latest: string, today: string = Today()): string[] => {
    const dates: string[] = [];
    for (let month = 1; dates.length < NUDGES; month++) {
        const date = AddMonths(latest, month);
        if (date >= today) dates.push(date);
    }
    return dates;
};
