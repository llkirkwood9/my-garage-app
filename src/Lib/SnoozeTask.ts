import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";
import { SnoozeNotification } from "./Notifications";

/**
 * Handles a notification's Snooze button. It doesn't open the app, so this is loaded from the
 * entry file, where it also runs when the system starts the app just for the button: through a
 * background task on Android, and through the usual listener on iOS.
 */
const TASK = "notification-buttons";

if (Platform.OS !== "web") {
    Notifications.addNotificationResponseReceivedListener((response) => {
        SnoozeNotification(response);
    });
    const waiting = Notifications.getLastNotificationResponse();
    if (waiting) SnoozeNotification(waiting);
}

if (Platform.OS === "android") {
    TaskManager.defineTask<Notifications.NotificationTaskPayload>(TASK, async ({ data }) => {
        if (data && "actionIdentifier" in data) await SnoozeNotification(data);
    });
    Notifications.registerTaskAsync(TASK).catch((error) =>
        console.warn("Snoozing in the background isn't available", error)
    );
}
