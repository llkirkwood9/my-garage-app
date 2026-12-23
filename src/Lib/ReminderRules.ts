import type { Reminder } from "../Models/Reminder";
import type { DistanceUnit, Settings } from "../Models/Settings";
import { AddDays, AddMonths, DaysBetween, FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ValidOdometer } from "./VehicleRules";

/** Where a reminder stands today. */
export type ReminderState = "Overdue" | "DueSoon" | "Upcoming" | "Done";

/**
 * Where a reminder stands: overdue once either its date or its odometer is reached, due soon
 * within the lead days or distance, or when it has probably been driven that far, otherwise upcoming.
 * @param reminder The reminder, with its vehicle's odometer.
 * @param settings The lead days and distance.
 * @param today Today's yyyy-mm-dd.
 * @returns Its state.
 */
export const ReminderStateOf = (
    reminder: Reminder,
    settings: Required<Settings>,
    today: string = Today()
): ReminderState => {
    if (reminder.completedAt) return "Done";
    const odometer = reminder.vehicleOdometer;
    const due = reminder.dueOdometer;
    const byDistance =
        due !== null && due !== undefined && odometer !== null && odometer !== undefined;

    if (reminder.dueDate && reminder.dueDate <= today) return "Overdue";
    if (byDistance && odometer >= due) return "Overdue";
    if (reminder.dueDate && DaysBetween(today, reminder.dueDate) <= settings.reminderLeadDays)
        return "DueSoon";
    if (byDistance && odometer >= due - settings.reminderLeadDistance) return "DueSoon";
    if (
        reminder.estimatedDate &&
        DaysBetween(today, reminder.estimatedDate) <= settings.reminderLeadDays
    )
        return "DueSoon";
    return "Upcoming";
};

/** The order states are listed in: most urgent first. */
export const STATE_ORDER: Record<ReminderState, number> = {
    Overdue: 0,
    DueSoon: 1,
    Upcoming: 2,
    Done: 3,
};

/**
 * How far the odometer alerts should have gone for a reading: 0 none, 1 due soon, 2 due.
 * @param reminder The reminder.
 * @param odometer The vehicle's reading.
 * @param leadDistance How far ahead counts as due soon.
 * @returns The alert stage.
 */
export const MileageStage = (
    reminder: Reminder,
    odometer: number | null | undefined,
    leadDistance: number
): number => {
    const due = reminder.dueOdometer;
    if (reminder.completedAt || due === null || due === undefined) return 0;
    if (odometer === null || odometer === undefined) return 0;
    if (odometer >= due) return 2;
    if (leadDistance > 0 && odometer >= due - leadDistance) return 1;
    return 0;
};

/**
 * What a reminder becomes once it is done. A repeating one rolls forward from when it was done;
 * a one-off is marked complete.
 * @param reminder The reminder.
 * @param doneDate yyyy-mm-dd it was done.
 * @param doneOdometer The reading when done, if known.
 * @returns The changed reminder.
 */
export const CompleteReminder = (
    reminder: Reminder,
    doneDate: string,
    doneOdometer: number | null
): Reminder => {
    const repeats = Boolean(reminder.repeatMonths) || Boolean(reminder.repeatDistance);
    if (!repeats) return { ...reminder, completedAt: doneDate };

    const odometerBase = doneOdometer ?? reminder.vehicleOdometer ?? reminder.dueOdometer ?? null;
    return {
        ...reminder,
        dueDate: reminder.repeatMonths ? AddMonths(doneDate, reminder.repeatMonths) : null,
        dueOdometer:
            reminder.repeatDistance && odometerBase !== null
                ? odometerBase + reminder.repeatDistance
                : null,
        mileageAlerted: 0,
        completedAt: null,
    };
};

/**
 * When the notifications for a reminder's due date go out: a heads-up the lead days before, then
 * on the day. Past times are dropped; an overdue reminder shows in the app instead.
 * @param reminder The reminder.
 * @param settings Lead days and the hour to notify.
 * @param now The current time.
 * @returns The times, each with whether it is the heads-up.
 */
export const ReminderFireTimes = (
    reminder: Reminder,
    settings: Required<Settings>,
    now: Date = new Date()
): { at: Date; early: boolean }[] => {
    if (reminder.completedAt || !reminder.dueDate) return [];
    const times: { at: Date; early: boolean }[] = [];
    if (settings.reminderLeadDays > 0)
        times.push({
            at: AtHour(AddDays(reminder.dueDate, -settings.reminderLeadDays), settings.notifyHour),
            early: true,
        });
    times.push({ at: AtHour(reminder.dueDate, settings.notifyHour), early: false });
    return times.filter((time) => time.at > now);
};

/**
 * A plain date at a given hour, local time.
 * @param value yyyy-mm-dd.
 * @param hour 0-23.
 * @returns The moment.
 */
export const AtHour = (value: string, hour: number): Date => {
    const date = FromDateValue(value) ?? new Date();
    date.setHours(hour, 0, 0, 0);
    return date;
};

/**
 * Checks a reminder before it is saved.
 * @param reminder The reminder.
 * @returns The problem, or null when it is fine.
 */
export const ValidateReminder = (reminder: Reminder): string | null => {
    if (!reminder.vehicleId) return "Pick the vehicle.";
    if (!reminder.title?.trim()) return "Say what the reminder is for.";
    if (reminder.title.length > Limits.title) return "The title is too long.";
    if (!reminder.dueDate && (reminder.dueOdometer === null || reminder.dueOdometer === undefined))
        return "Give a due date, a due odometer reading, or both.";
    if (reminder.dueDate && !FromDateValue(reminder.dueDate)) return "Pick a valid due date.";
    if (
        reminder.dueOdometer !== null &&
        reminder.dueOdometer !== undefined &&
        !ValidOdometer(reminder.dueOdometer)
    )
        return "Enter the due odometer as a whole number.";
    const months = reminder.repeatMonths;
    if (
        months !== null &&
        months !== undefined &&
        (!Number.isInteger(months) || months < 1 || months > Limits.months)
    )
        return `Repeat every 1 to ${Limits.months} months.`;
    const distance = reminder.repeatDistance;
    if (
        distance !== null &&
        distance !== undefined &&
        (!Number.isInteger(distance) || distance < 1 || !ValidOdometer(distance))
    )
        return "Enter the repeat distance as a whole number.";
    if (months && !reminder.dueDate) return "A reminder that repeats by months needs a due date.";
    if (distance && (reminder.dueOdometer === null || reminder.dueOdometer === undefined))
        return "A reminder that repeats by distance needs a due odometer reading.";
    if ((reminder.notes ?? "").length > Limits.notes) return "The notes are too long.";
    return null;
};

/** A service and how often it comes round. */
export type ScheduledService = {
    title: string;
    months: number | null;
    distance: number | null;
};

/**
 * Common services and how often they come round, in months and miles, to start a reminder from.
 * Paperwork falls on its own date, so it isn't part of a service schedule.
 */
export const REMINDER_PRESETS: (ScheduledService & { paperwork?: boolean })[] = [
    { title: "Oil change", months: 6, distance: 5000 },
    { title: "Tire rotation", months: 6, distance: 6000 },
    { title: "Brake inspection", months: 12, distance: 12000 },
    { title: "Engine air filter", months: 24, distance: 15000 },
    { title: "Cabin air filter", months: 12, distance: 15000 },
    { title: "Wiper blades", months: 12, distance: null },
    { title: "Brake fluid", months: 24, distance: null },
    { title: "Transmission fluid", months: null, distance: 60000 },
    { title: "Spark plugs", months: null, distance: 60000 },
    { title: "Coolant flush", months: 60, distance: 60000 },
    { title: "Registration renewal", months: 12, distance: null, paperwork: true },
    { title: "State inspection", months: 12, distance: null, paperwork: true },
];

/**
 * A preset's distance in the user's unit, to the nearest thousand.
 * @param miles The preset's distance.
 * @param unit Miles or kilometres.
 * @returns The distance, or null when it goes by time only.
 */
export const PresetDistance = (miles: number | null, unit: DistanceUnit): number | null =>
    miles === null || unit === "mi" ? miles : Math.round((miles * 1.609) / 1000) * 1000;

/**
 * Turns chosen services into repeating reminders, first due one interval from now.
 * @param vehicleId The vehicle.
 * @param odometer Its reading; needed by any service that goes by distance.
 * @param services The services and their intervals.
 * @param today Today's yyyy-mm-dd.
 * @returns The reminders, or the problem with one of them.
 */
export const ScheduleReminders = (
    vehicleId: number,
    odometer: number | null,
    services: ScheduledService[],
    today: string = Today()
): Reminder[] | string => {
    const reminders: Reminder[] = [];
    for (const { title, months, distance } of services) {
        if (months === null && distance === null) return `${title} needs an interval.`;
        if (distance !== null && odometer === null)
            return "Enter the odometer to use distance intervals.";
        const reminder: Reminder = {
            vehicleId,
            title,
            repeatMonths: months,
            repeatDistance: distance,
            dueDate: months === null ? null : today,
            dueOdometer: distance === null ? null : odometer! + distance,
        };
        // Checked before the date is worked out, which needs a sensible number of months.
        const problem = ValidateReminder(reminder);
        if (problem) return `${title}: ${problem}`;
        if (months !== null) reminder.dueDate = AddMonths(today, months);
        reminders.push(reminder);
    }
    return reminders;
};

/**
 * Adds to each vehicle how many of its reminders are overdue or due soon and how many inspection
 * follow-ups are open, for the garage list.
 * @param vehicles The vehicles.
 * @param reminders Every open reminder.
 * @param followUps Every open follow-up.
 * @param settings Lead days and distance.
 * @returns The vehicles with their counts.
 */
export const SummarizeVehicles = <V extends { id?: number }>(
    vehicles: V[],
    reminders: Reminder[],
    followUps: { vehicleId?: number }[],
    settings: Required<Settings>
): (V & { overdueCount: number; dueSoonCount: number; followUpCount: number })[] => {
    const today = Today();
    return vehicles.map((vehicle) => {
        const states = reminders
            .filter((r) => r.vehicleId === vehicle.id)
            .map((r) => ReminderStateOf(r, settings, today));
        return {
            ...vehicle,
            overdueCount: states.filter((s) => s === "Overdue").length,
            dueSoonCount: states.filter((s) => s === "DueSoon").length,
            followUpCount: followUps.filter((f) => f.vehicleId === vehicle.id).length,
        };
    });
};
