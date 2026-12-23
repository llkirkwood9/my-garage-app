import type { SQLiteDatabase } from "expo-sqlite";
import type { Reminder } from "../Models/Reminder";
import type { Settings } from "../Models/Settings";
import { CallDb } from "../Lib/CallDb";
import { DB } from "../Lib/Database";
import { FormatDistance, FormatShortDate, Today } from "../Lib/Format";
import { STATUS_LOOKS } from "../Lib/InspectionRules";
import { NudgeDates } from "../Lib/MileageRules";
import {
    NotificationsAllowed,
    NotifyNow,
    ReplaceScheduled,
    ScheduledCount,
} from "../Lib/Notifications";
import type { PlannedNotification } from "../Lib/Notifications";
import { AtHour, MileageStage, ReminderFireTimes } from "../Lib/ReminderRules";
import { Links } from "../Lib/Screens";
import { ReadSettings } from "../Lib/SettingsStore";
import { LoadDocuments, LoadFollowUps, LoadReadings, LoadReminders } from "./Queries";

/** Syncs run one after another, so two saves close together can't interleave their schedules. */
let queue: Promise<unknown> = Promise.resolve();

//*** PUT METHODS ***//

/**
 * Rebuilds every scheduled notification from the database: each reminder's heads-up and due-day
 * notifications, each open yellow or red item's follow-up, each document's expiry, and prompts to
 * update the odometer. Called after anything that changes them, and at start-up. Quietly does
 * nothing when notifications aren't allowed.
 * @returns How many are scheduled, or null when it failed.
 */
export const SyncNotifications = (): Promise<number | null> => {
    const run = queue.then(() =>
        CallDb(
            async () => {
                if (!(await NotificationsAllowed(false))) return 0;
                const settings = ReadSettings();
                const db = DB();
                const planned: PlannedNotification[] = [];

                const reminders = await LoadReminders(db);
                for (const reminder of reminders) {
                    for (const time of ReminderFireTimes(reminder, settings)) {
                        planned.push({
                            title: time.early
                                ? `${reminder.title} coming up`
                                : `${reminder.title} is due`,
                            body: `${reminder.vehicleName} - due ${FormatShortDate(reminder.dueDate)}`,
                            at: time.at,
                            url: Links.vehicle(reminder.vehicleId!),
                        });
                    }
                }

                planned.push(...MileageNotifications(reminders, settings));
                planned.push(...(await OdometerNudges(db, reminders, settings)));

                for (const item of await LoadFollowUps(db)) {
                    if (!item.followUpDate) continue;
                    planned.push({
                        title: `Check ${item.name}`,
                        body: `${item.vehicleName} - marked ${STATUS_LOOKS[item.status!].label.toLowerCase()} on ${FormatShortDate(item.inspectionDate)}`,
                        at: AtHour(item.followUpDate, settings.notifyHour),
                        url: Links.inspection(item.vehicleId!, item.inspectionId!),
                    });
                }

                for (const document of await LoadDocuments(db)) {
                    const expiry = { dueDate: document.expiryDate };
                    for (const time of ReminderFireTimes(expiry, settings)) {
                        planned.push({
                            title: time.early
                                ? `${document.title} expires soon`
                                : `${document.title} expires today`,
                            body: `${document.vehicleName} - ${FormatShortDate(document.expiryDate)}`,
                            at: time.at,
                            url: Links.document(document.vehicleId!, document.id!),
                        });
                    }
                }

                return ReplaceScheduled(planned);
            },
            null,
            "Reminders couldn't be scheduled. Open Settings to try again."
        )
    );
    queue = run;
    return run;
};

/**
 * Notifications for when reminders will probably reach their due odometer. One whose due date
 * comes first is left to that, and one a reading already alerted about isn't repeated.
 * @param reminders Every open reminder.
 * @param settings Lead days, the hour to notify and the distance unit.
 * @returns The notifications.
 */
const MileageNotifications = (
    reminders: Reminder[],
    settings: Required<Settings>
): PlannedNotification[] =>
    reminders
        .filter(
            ({ estimatedDate, dueDate, mileageAlerted }) =>
                estimatedDate && !(dueDate && dueDate <= estimatedDate) && !mileageAlerted
        )
        .flatMap((reminder) =>
            ReminderFireTimes({ dueDate: reminder.estimatedDate }, settings).map((time) => ({
                title: time.early
                    ? `${reminder.title} coming up`
                    : `${reminder.title} is probably due`,
                body: `${reminder.vehicleName} - due at ${FormatDistance(reminder.dueOdometer, settings.distanceUnit)}, around ${FormatShortDate(reminder.estimatedDate)}`,
                at: time.at,
                url: Links.vehicle(reminder.vehicleId!),
            }))
        );

/**
 * Monthly prompts to update the odometer of each vehicle with a mileage reminder, counted from its
 * latest reading, so logging one anywhere puts them off.
 * @param db The database.
 * @param reminders Every open reminder.
 * @param settings The hour to notify.
 * @returns The notifications.
 */
const OdometerNudges = async (
    db: SQLiteDatabase,
    reminders: Reminder[],
    settings: Required<Settings>
): Promise<PlannedNotification[]> => {
    const names = new Map(
        reminders.filter((r) => r.dueOdometer !== null).map((r) => [r.vehicleId!, r.vehicleName!])
    );
    if (names.size === 0) return [];
    const readings = await LoadReadings(db);
    const today = Today();
    return [...names].flatMap(([vehicleId, vehicleName]) => {
        const dates = (readings.get(vehicleId) ?? []).map((r) => r.date).filter((d) => d <= today);
        return NudgeDates(dates.sort().at(-1) ?? today, today).map((date) => ({
            title: "Update the odometer",
            body: vehicleName,
            at: AtHour(date, settings.notifyHour),
            url: Links.vehicle(vehicleId),
        }));
    });
};

/**
 * Notifies, once per stage, about reminders a new odometer reading has reached or come within
 * the warning distance of.
 * @param vehicleId The vehicle whose reading changed.
 */
export const CheckMileage = async (vehicleId: number): Promise<void> => {
    await CallDb(async () => {
        const settings = ReadSettings();
        const db = DB();
        const allowed = await NotificationsAllowed(false);
        // From the whole garage's, which leaves out archived vehicles.
        const open = (await LoadReminders(db)).filter((r) => r.vehicleId === vehicleId);
        for (const reminder of open) {
            const stage = MileageStage(
                reminder,
                reminder.vehicleOdometer,
                settings.reminderLeadDistance
            );
            if (stage <= (reminder.mileageAlerted ?? 0)) continue;
            await db.runAsync("UPDATE Reminders SET MileageAlerted = ? WHERE Id = ?", [
                stage,
                reminder.id!,
            ]);
            if (!allowed) continue;
            const due = FormatDistance(reminder.dueOdometer, settings.distanceUnit);
            await NotifyNow(
                stage === 2 ? `${reminder.title} is due` : `${reminder.title} coming up`,
                `${reminder.vehicleName} - due at ${due}`,
                Links.vehicle(vehicleId)
            );
        }
    }, undefined);
};

//*** POST METHODS ***//

/**
 * Sends a notification straight away, so the user can see notifications are working.
 * @returns True when it was sent; false when notifications are off.
 */
export const SendTestNotification = async (): Promise<boolean> =>
    CallDb(
        async () => {
            if (!(await NotificationsAllowed(true))) return false;
            await NotifyNow("Wrenchkeeper", "Notifications are working.", Links.settings);
            return true;
        },
        false,
        "The test notification couldn't be sent."
    );

//*** GET METHODS ***//

/**
 * How many notifications are waiting to go out.
 * @returns The count, or null when it can't be read.
 */
export const GetScheduledCount = async (): Promise<number | null> =>
    CallDb(() => ScheduledCount(), null, "Scheduled notifications couldn't be read.");
