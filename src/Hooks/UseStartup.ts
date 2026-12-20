import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { MigrateDatabase, DB } from "../Lib/Database";
import { ConfigureNotifications, NotificationsAllowed } from "../Lib/Notifications";
import { DeleteUnusedPhotos, LoadPhotos } from "../Lib/Photos";
import { AsHref } from "../Lib/Screens";
import { LoadPhotoNamesInUse } from "../Services/AttachmentServices";
import { SyncNotifications } from "../Services/NotificationServices";
import { ApplyStoredTheme } from "./UseTheme";

/**
 * Gets the device ready before the first screen draws: the database schema, the theme and the
 * notification setup. Then, in the background, asks for notifications the first time, tops up the
 * schedule and tidies away photos from entries that were never saved.
 * @returns Whether the app is ready to draw, and any error that stopped it.
 */
export const useStartup = () => {
    const [ready, setReady] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const start = async () => {
            try {
                await MigrateDatabase();
                await LoadPhotos();
                ApplyStoredTheme();
                await ConfigureNotifications();
                setReady(true);
            } catch (failure) {
                console.error("Start-up failed", failure);
                setError("Wrenchkeeper couldn't open its data. Close the app and try again.");
                return;
            }

            await NotificationsAllowed(true).catch(() => false);
            await SyncNotifications();
            try {
                DeleteUnusedPhotos(await LoadPhotoNamesInUse(DB()));
            } catch (failure) {
                console.warn("Tidying photos failed", failure);
            }
        };
        start();
    }, []);

    return { ready, error };
};

/**
 * Opens the screen a notification points to when it is tapped, including the tap that launched
 * the app.
 * @param ready Only navigate once the app has drawn its screens.
 */
const useNativeNotificationLinks = (ready: boolean): void => {
    const response = Notifications.useLastNotificationResponse();

    useEffect(() => {
        if (!ready || !response) return;
        const url = response.notification.request.content.data?.url;
        if (typeof url === "string" && url.startsWith("/")) router.push(AsHref(url));
        Notifications.clearLastNotificationResponse();
    }, [ready, response]);
};

/**
 * Opens the screen a notification points to when it is tapped. Browsers get no notifications
 * from the app, so there is nothing to open there.
 */
export const useNotificationLinks: (ready: boolean) => void =
    Platform.OS === "web" ? () => undefined : useNativeNotificationLinks;
