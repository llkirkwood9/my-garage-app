import type { Reminder } from "../Models/Reminder";
import { CallDb, Rejected } from "../Lib/CallDb";
import { ClearSnoozed } from "../Lib/Snooze";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { Today } from "../Lib/Format";
import { CompleteReminder as CompletedVersion, ValidateReminder } from "../Lib/ReminderRules";
import { ValidOdometer } from "../Lib/VehicleRules";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { LoadReminders } from "./Queries";
import { RaiseOdometer } from "./VehicleServices";

//*** GET METHODS ***//

/**
 * Open reminders, soonest first.
 * @param vehicleId Only this vehicle's, when given.
 * @param includeDone Also list finished one-off reminders, last.
 * @returns The reminders; empty on failure.
 */
export const GetReminders = async (vehicleId?: number, includeDone = false): Promise<Reminder[]> =>
    CallDb(
        () => LoadReminders(DB(), { vehicleId, includeDone }),
        [],
        "Reminders couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates a reminder, then reschedules notifications. Changing the due odometer starts
 * its odometer alerts over.
 * @param reminder The reminder; no id adds it.
 * @returns The saved reminder, or null when it was rejected or failed.
 */
export const SaveReminder = async (reminder: Reminder): Promise<Reminder | null> => {
    if (Rejected(ValidateReminder(reminder))) return null;
    const saved = await CallDb(async () => {
        const db = DB();
        const values = [
            reminder.vehicleId!,
            reminder.title!.trim(),
            reminder.notes ?? "",
            reminder.dueDate ?? null,
            reminder.dueOdometer ?? null,
            reminder.repeatMonths ?? null,
            reminder.repeatDistance ?? null,
        ];
        let id = reminder.id ?? 0;
        if (id) {
            await db.runAsync(
                `UPDATE Reminders SET VehicleId = ?, Title = ?, Notes = ?, DueDate = ?, DueOdometer = ?, RepeatMonths = ?,
                 RepeatDistance = ?, MileageAlerted = CASE WHEN DueOdometer IS ? THEN MileageAlerted ELSE 0 END
                 WHERE Id = ?`,
                [...values, reminder.dueOdometer ?? null, id]
            );
        } else {
            const result = await db.runAsync(
                `INSERT INTO Reminders (VehicleId, Title, Notes, DueDate, DueOdometer, RepeatMonths, RepeatDistance, CreatedAt)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [...values, NowStamp()]
            );
            id = result.lastInsertRowId;
        }
        return (await LoadReminders(db, { reminderId: id, includeDone: true }))[0] ?? null;
    }, null);
    if (!saved) return null;
    ClearSnoozed(`reminder:${saved.id}`);
    await CheckMileage(saved.vehicleId!);
    await SyncNotifications();
    return saved;
};

/**
 * Adds several reminders to a vehicle at once: all of them, or none.
 * @param vehicleId The vehicle.
 * @param reminders The new reminders, already checked.
 * @param odometer The reading they count from; raises the vehicle's if it is higher.
 * @returns True when they were saved.
 */
export const AddReminders = async (
    vehicleId: number,
    reminders: Reminder[],
    odometer: number | null
): Promise<boolean> => {
    if (odometer !== null && !ValidOdometer(odometer)) {
        Rejected("Enter the odometer as a whole number.");
        return false;
    }
    const saved = await CallDb(async () => {
        await RunInTransaction(DB(), async (txn) => {
            for (const reminder of reminders)
                await txn.runAsync(
                    `INSERT INTO Reminders (VehicleId, Title, DueDate, DueOdometer, RepeatMonths, RepeatDistance, CreatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                        vehicleId,
                        reminder.title!,
                        reminder.dueDate ?? null,
                        reminder.dueOdometer ?? null,
                        reminder.repeatMonths ?? null,
                        reminder.repeatDistance ?? null,
                        NowStamp(),
                    ]
                );
            await RaiseOdometer(txn, vehicleId, odometer, Today());
        });
        return true;
    }, false);
    if (!saved) return false;
    await CheckMileage(vehicleId);
    await SyncNotifications();
    return true;
};

/** How a reminder was done, from the "Mark done" sheet. */
export type ReminderDone = {
    doneDate: string;
    odometer: number | null;
    /** Also add it to the vehicle's maintenance history. */
    logMaintenance: boolean;
    costCents?: number | null;
    shop?: string;
};

/**
 * Marks a reminder done: a repeating one rolls forward to its next due date or reading, a one-off
 * is closed. Optionally logs it as maintenance, so a receipt can be added there.
 * @param reminder The reminder.
 * @param done When and at what reading it was done.
 * @returns The new maintenance record's id (0 when none was logged), or null on failure.
 */
export const CompleteReminder = async (
    reminder: Reminder,
    done: ReminderDone
): Promise<number | null> => {
    if (!reminder.id || !reminder.vehicleId) return null;
    if (done.doneDate > Today() && Rejected("The date done can't be in the future.")) return null;
    if (
        done.odometer !== null &&
        !ValidOdometer(done.odometer) &&
        Rejected("Enter the odometer as a whole number.")
    )
        return null;

    const next = CompletedVersion(reminder, done.doneDate, done.odometer);
    const recordId = await CallDb(async () => {
        let id = 0;
        await RunInTransaction(DB(), async (txn) => {
            await txn.runAsync(
                "UPDATE Reminders SET DueDate = ?, DueOdometer = ?, MileageAlerted = ?, CompletedAt = ? WHERE Id = ?",
                [
                    next.dueDate ?? null,
                    next.dueOdometer ?? null,
                    next.mileageAlerted ?? 0,
                    next.completedAt ?? null,
                    reminder.id!,
                ]
            );
            await RaiseOdometer(txn, reminder.vehicleId!, done.odometer, done.doneDate);
            if (done.logMaintenance) {
                const result = await txn.runAsync(
                    `INSERT INTO MaintenanceRecords (VehicleId, Title, Category, ServiceDate, Odometer, CostCents, Shop, Notes, CreatedAt)
                     VALUES (?, ?, '', ?, ?, ?, ?, ?, ?)`,
                    [
                        reminder.vehicleId!,
                        reminder.title!,
                        done.doneDate,
                        done.odometer,
                        done.costCents ?? null,
                        done.shop?.trim() ?? "",
                        reminder.notes ?? "",
                        NowStamp(),
                    ]
                );
                id = result.lastInsertRowId;
            }
        });
        return id;
    }, null);
    if (recordId === null) return null;
    ClearSnoozed(`reminder:${reminder.id}`);
    await CheckMileage(reminder.vehicleId);
    await SyncNotifications();
    return recordId;
};

//*** DELETE METHODS ***//

/**
 * Deletes a reminder and its notifications.
 * @param id The reminder.
 * @returns True when it was deleted.
 */
export const DeleteReminder = async (id: number): Promise<boolean> => {
    const ok = await CallDb(async () => {
        await DB().runAsync("DELETE FROM Reminders WHERE Id = ?", [id]);
        return true;
    }, false);
    if (ok) await SyncNotifications();
    return ok;
};
