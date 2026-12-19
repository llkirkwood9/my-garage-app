import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

/** The Android channel every notification goes through, so it can be turned off in one place. */
const CHANNEL_ID = "reminders";

/**
 * iOS keeps at most 64 pending notifications per app; the app schedules up to this many, soonest
 * first, and tops the list up every time it syncs.
 */
export const MAX_SCHEDULED = 60;

/** A notification to schedule. `url` is the screen a tap opens. */
export type PlannedNotification = {
    title: string;
    body: string;
    at: Date;
    url: string;
};

/**
 * Sets how notifications show while the app is open (as a banner, with sound) and creates the
 * Android channel. Run once at start-up.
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
    for (const notification of upcoming) {
        await Notifications.scheduleNotificationAsync({
            content: {
                title: notification.title,
                body: notification.body,
                data: { url: notification.url },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: notification.at,
                channelId: CHANNEL_ID,
            },
        });
    }
    return upcoming.length;
};

/**
 * Shows a notification now, such as when an odometer reading passes a reminder.
 * @param title The headline.
 * @param body The detail.
 * @param url The screen a tap opens.
 */
export const NotifyNow = async (title: string, body: string, url: string): Promise<void> => {
    await Notifications.scheduleNotificationAsync({
        content: { title, body, data: { url } },
        trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
    });
};

/**
 * How many notifications are waiting to go out.
 * @returns The count.
 */
export const ScheduledCount = async (): Promise<number> =>
    Platform.OS === "web" ? 0 : (await Notifications.getAllScheduledNotificationsAsync()).length;
