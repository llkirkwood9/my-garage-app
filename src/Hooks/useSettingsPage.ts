import { useCallback, useEffect, useState } from "react";
import { AppState, Linking } from "react-native";
import { useSettings } from "../Context/SettingsContext";
import type { Settings } from "../Models/Settings";
import { Authenticate, HasScreenLock } from "../Lib/AppLock";
import { Rejected } from "../Lib/CallDb";
import { NumberInput, ParseWholeNumber } from "../Lib/Format";
import { NotificationsAllowed } from "../Lib/Notifications";
import type { OpenBackup } from "../Lib/Backup";
import { ReadSettings, ValidateSettings, WriteSettings } from "../Lib/SettingsStore";
import { Toast } from "../Lib/Toast";
import { CreateBackup, LastBackup, PickBackup, RestoreBackup } from "../Services/BackupServices";
import {
    GetScheduledCount,
    SendTestNotification,
    SyncNotifications,
} from "../Services/NotificationServices";

/** The number settings as typed. */
type NumberFields =
    "yellowFollowUpDays" | "redFollowUpDays" | "reminderLeadDays" | "reminderLeadDistance";

/**
 * The number settings as their fields show them.
 * @param settings The settings.
 * @returns Each field's text.
 */
const ToNumbers = (settings: Settings): Record<NumberFields, string> => ({
    yellowFollowUpDays: NumberInput(settings.yellowFollowUpDays),
    redFollowUpDays: NumberInput(settings.redFollowUpDays),
    reminderLeadDays: NumberInput(settings.reminderLeadDays),
    reminderLeadDistance: NumberInput(settings.reminderLeadDistance),
});

/**
 * The settings screen: follow-up and reminder timing, units, theme, and notification status.
 * @returns The form and its actions.
 */
export const useSettingsPage = () => {
    const settings = useSettings();
    const [numbers, setNumbers] = useState<Record<NumberFields, string>>(() => ToNumbers(settings));
    const [busy, setBusy] = useState<"backup" | "restore" | null>(null);
    const [lastBackup, setLastBackup] = useState<string | null>(LastBackup);
    const [backup, setBackup] = useState<OpenBackup | null>(null);
    const [allowed, setAllowed] = useState<boolean | null>(null);
    const [scheduled, setScheduled] = useState<number | null>(null);

    /**
     * Reads whether notifications are on and how many are waiting.
     */
    const loadStatus = useCallback(async () => {
        setAllowed(await NotificationsAllowed(false));
        setScheduled(await GetScheduledCount());
    }, []);

    useEffect(() => {
        loadStatus();
        // Coming back from the system Settings app may have turned notifications on.
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") loadStatus();
        });
        return () => subscription.remove();
    }, [loadStatus]);

    /**
     * Saves a change and reschedules notifications, whose times may depend on it.
     * @param changes What changed.
     * @returns True when it was saved.
     */
    const save = async (changes: Settings): Promise<boolean> => {
        const next = { ...settings, ...changes };
        if (Rejected(ValidateSettings(next))) return false;
        WriteSettings(next);
        await SyncNotifications();
        await loadStatus();
        return true;
    };

    /**
     * Turns the app's lock on or off, once its owner has shown it's them.
     * @param appLock On or off.
     */
    const setAppLock = async (appLock: boolean) => {
        if (appLock && !(await HasScreenLock())) {
            Toast.Warning("Set up a screen lock on this device first.");
            return;
        }
        if (await Authenticate(appLock ? "Turn on the app lock" : "Turn off the app lock"))
            await save({ appLock });
    };

    /**
     * Changes a number as it is typed.
     * @param field The setting.
     * @param text What was typed.
     */
    const setNumber = (field: NumberFields, text: string) =>
        setNumbers((current) => ({ ...current, [field]: text }));

    /**
     * Saves a typed number when its field is left, or puts back the saved value if it was blank.
     * @param field The setting.
     */
    const commitNumber = async (field: NumberFields) => {
        const value = ParseWholeNumber(numbers[field]);
        if (value === null) {
            setNumber(field, NumberInput(settings[field]));
            return;
        }
        if (value === settings[field]) return;
        if (!(await save({ [field]: value }))) setNumber(field, NumberInput(settings[field]));
    };

    /**
     * Turns notifications on, asking the first time and sending to Settings after a refusal.
     */
    const enableNotifications = async () => {
        if (await NotificationsAllowed(true)) {
            Toast.Success("Notifications are on.");
            await SyncNotifications();
        } else {
            await Linking.openSettings();
        }
        await loadStatus();
    };

    /**
     * Sends a test notification.
     */
    const sendTest = async () => {
        if (await SendTestNotification()) Toast.Info("Test notification sent.");
        else Toast.Warning("Notifications are off for Wrenchkeeper.");
        await loadStatus();
    };

    /**
     * Rebuilds every scheduled notification, in case anything was missed.
     */
    const resync = async () => {
        const count = await SyncNotifications();
        if (count !== null)
            Toast.Success(`${count} notification${count === 1 ? "" : "s"} scheduled.`);
        await loadStatus();
    };

    /**
     * Makes a backup and hands it to the share sheet, or downloads it in a browser.
     */
    const backUp = async () => {
        setBusy("backup");
        await CreateBackup();
        setLastBackup(LastBackup());
        setBusy(null);
    };

    /**
     * Picks a backup to restore; nothing changes until it is confirmed.
     */
    const pickBackup = async () => {
        setBusy("restore");
        setBackup(await PickBackup());
        setBusy(null);
    };

    /**
     * Replaces everything with the picked backup.
     */
    const restore = async () => {
        if (!backup) return;
        setBackup(null);
        setBusy("restore");
        if (await RestoreBackup(backup)) {
            setNumbers(ToNumbers(ReadSettings()));
            setLastBackup(LastBackup());
            Toast.Success("Backup restored.");
        }
        await loadStatus();
        setBusy(null);
    };

    /**
     * Puts the picked backup down without restoring it.
     */
    const cancelRestore = () => {
        backup?.close();
        setBackup(null);
    };

    return {
        settings,
        numbers,
        allowed,
        scheduled,
        save,
        setAppLock,
        setNumber,
        commitNumber,
        enableNotifications,
        sendTest,
        resync,
        busy,
        lastBackup,
        backup,
        backUp,
        pickBackup,
        restore,
        cancelRestore,
    };
};
