import { router } from "expo-router";
import type { Reminder } from "../Models/Reminder";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { SetFollowUpResolved } from "../Services/InspectionServices";
import { CompleteReminder, DeleteReminder, SaveReminder } from "../Services/ReminderServices";
import type { ReminderDone } from "../Services/ReminderServices";

/**
 * What can be done to a reminder or follow-up, from the vehicle screen or the reminders tab.
 * @param onChanged Reloads the screen after a change.
 * @returns The actions.
 */
export const useReminderActions = (onChanged: () => unknown) => {
    /**
     * Adds or updates a reminder.
     * @param reminder The reminder.
     * @returns True when it was saved.
     */
    const saveReminder = async (reminder: Reminder): Promise<boolean> => {
        const saved = await SaveReminder(reminder);
        if (!saved) return false;
        Toast.Success(reminder.id ? "Reminder saved." : "Reminder added.");
        await onChanged();
        return true;
    };

    /**
     * Marks a reminder done. When it was logged as maintenance, opens the new record so a
     * receipt can be added.
     * @param reminder The reminder.
     * @param done How it was done.
     * @returns True when it was saved.
     */
    const completeReminder = async (reminder: Reminder, done: ReminderDone): Promise<boolean> => {
        const recordId = await CompleteReminder(reminder, done);
        if (recordId === null) return false;
        const repeats = Boolean(reminder.repeatMonths || reminder.repeatDistance);
        Toast.Success(repeats ? "Done - the next one is scheduled." : "Reminder done.");
        await onChanged();
        if (recordId) router.push(AsHref(Links.maintenance(reminder.vehicleId!, recordId)));
        return true;
    };

    /**
     * Deletes a reminder.
     * @param reminder The reminder.
     * @returns True when it was deleted.
     */
    const deleteReminder = async (reminder: Reminder): Promise<boolean> => {
        if (!(await DeleteReminder(reminder.id!))) return false;
        Toast.Success("Reminder deleted.");
        await onChanged();
        return true;
    };

    /**
     * Marks a yellow or red inspection item dealt with, which stops its reminder.
     * @param itemId The item.
     * @returns True when it was saved.
     */
    const resolveFollowUp = async (itemId: number): Promise<boolean> => {
        if (!(await SetFollowUpResolved(itemId, true))) return false;
        Toast.Success("Marked as dealt with.");
        await onChanged();
        return true;
    };

    return { saveReminder, completeReminder, deleteReminder, resolveFollowUp };
};
