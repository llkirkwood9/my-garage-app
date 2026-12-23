import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { AddDays, Today } from "./Format";
import { AtHour } from "./ReminderRules";
import { ReadSettings } from "./SettingsStore";
import { SaveSnoozed } from "./Snooze";

/** The Android channel every notification goes through, so it can be turned off in one place. */
const CHANNEL_ID = "reminders";

/**
 * iOS keeps at most 64 pending notifications per app; the app schedules up to this many, soonest
 * first, and tops the list up every time it syncs.
 */
export const MAX_SCHEDULED = 60;

/** The buttons a notification has: Snooze, and Done on a reminder. */
const CATEGORIES = { snooze: "snooze", reminder: "reminder" };
const SNOOZE = "SNOOZE";
const DONE = "DONE";

/** What a notification says and does. */
export type NotificationDetails = {
    title: string;
    body: string;
    /** The screen a tap opens. */
    url: string;
    /** What it is about, such as "reminder:5"; with one, it can be snoozed. */
    key?: string;
    /** For a reminder, the screen its Done button opens. */
    doneUrl?: string;
};

/** A notification to schedule. */
export type PlannedNotification = NotificationDetails & {
    at: Date;
    /** Set for a snoozed one, so scheduling it twice leaves one. */
    identifier?: string;
};

/**
 * Sets how notifications show while the app is open (as a banner, with sound), their buttons, and
 * the Android channel. Run once at start-up.
 */
export const ConfigureNotifications = async (): Promise<void> => {
    Notifications.setNotificationHandler({
        handleNotification: async () => ({
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
        }),
    });
    if (Platform.OS === "web") return;
    const snooze = {
        identifier: SNOOZE,
        buttonTitle: "Snooze",
        options: { opensAppToForeground: false },
    };
    const done = {
        identifier: DONE,
        buttonTitle: "Done",
        options: { opensAppToForeground: true },
    };
    await Notifications.setNotificationCategoryAsync(CATEGORIES.snooze, [snooze]);
    await Notifications.setNotificationCategoryAsync(CATEGORIES.reminder, [snooze, done]);
    if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
            name: "Maintenance reminders",
            // The type checker confirms this exists; the lint rule can't read how the package exports it.
            // eslint-disable-next-line import/namespace
            importance: Notifications.AndroidImportance.HIGH,
        });
    }
};

/**
 * Whether the app may notify. Asks the first time; after a refusal, only Settings can change it.
 * @param ask Show the system prompt if it hasn't been answered yet.
 * @returns True when notifications are allowed.
 */
export const NotificationsAllowed = async (ask: boolean): Promise<boolean> => {
    if (Platform.OS === "web") return false;
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!ask || !current.canAskAgain) return false;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
};

/**
 * A notification as the system takes it.
 * @param details What it says and does.
 * @returns The content.
 */
const Content = ({
    title,
    body,
    url,
    key,
    doneUrl,
}: NotificationDetails): Notifications.NotificationContentInput => ({
    title,
    body,
    data: { url, key, doneUrl },
    categoryIdentifier: doneUrl ? CATEGORIES.reminder : key ? CATEGORIES.snooze : undefined,
});

/**
 * Schedules a notification.
 * @param planned The notification.
 */
const Schedule = async (planned: PlannedNotification): Promise<void> => {
    await Notifications.scheduleNotificationAsync({
        identifier: planned.identifier,
        content: Content(planned),
        trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: planned.at,
            channelId: CHANNEL_ID,
        },
    });
};

/**
 * The name a snoozed notification is scheduled under.
 * @param key What it is about.
 * @returns The identifier.
 */
export const SnoozeIdentifier = (key: string): string => `snoozed-${key}`;

/**
 * Handles a press of Snooze: the notification comes back tomorrow, at the hour they are sent.
 * Any other press is left alone.
 * @param response What was pressed, on which notification.
 */
export const SnoozeNotification = async (
    response: Notifications.NotificationResponse
): Promise<void> => {
    if (response.actionIdentifier !== SNOOZE) return;
    const { identifier, content } = response.notification.request;
    const { key, url, doneUrl } = (content.data ?? {}) as Partial<NotificationDetails>;
    if (!key || !url) return;
    try {
        const at = AtHour(AddDays(Today(), 1), ReadSettings().notifyHour);
        const details = { key, url, doneUrl, title: content.title ?? "", body: content.body ?? "" };
        SaveSnoozed({ ...details, at: at.toISOString() });
        await Schedule({ ...details, at, identifier: SnoozeIdentifier(key) });
        await Notifications.dismissNotificationAsync(identifier);
    } catch (error) {
        console.warn("Snoozing failed", error);
    }
};

/**
 * The screen a press on a notification opens: the reminder's sheet for Done, nothing for Snooze.
 * @param response What was pressed, on which notification.
 * @returns The path, or null when there is none.
 */
export const PressedUrl = (response: Notifications.NotificationResponse): string | null => {
    if (response.actionIdentifier === SNOOZE) return null;
    const { url, doneUrl } = (response.notification.request.content.data ??
        {}) as Partial<NotificationDetails>;
    const target = response.actionIdentifier === DONE ? doneUrl : url;
    return typeof target === "string" && target.startsWith("/") ? target : null;
};

/**
 * Replaces everything scheduled with a new plan, soonest first, up to the iOS limit.
 * @param planned Everything that should be scheduled.
 * @returns How many were scheduled.
 */
export const ReplaceScheduled = async (planned: PlannedNotification[]): Promise<number> => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    const now = Date.now();
    const upcoming = planned
        .filter((n) => n.at.getTime() > now)
        .sort((a, b) => a.at.getTime() - b.at.getTime())
        .slice(0, MAX_SCHEDULED);
    for (const notification of upcoming) await Schedule(notification);
    return upcoming.length;
};

/**
 * Shows a notification now, such as when an odometer reading passes a reminder.
 * @param details What it says and does.
 */
export const NotifyNow = async (details: NotificationDetails): Promise<void> => {
    await Notifications.scheduleNotificationAsync({
        content: Content(details),
        trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
    });
};

/**
 * How many notifications are waiting to go out.
 * @returns The count.
 */
export const ScheduledCount = async (): Promise<number> =>
    Platform.OS === "web" ? 0 : (await Notifications.getAllScheduledNotificationsAsync()).length;
