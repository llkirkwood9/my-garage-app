import { router } from "expo-router";
import * as QuickActions from "expo-quick-actions";
import { useEffect } from "react";
import { Platform } from "react-native";
import { AsHref, Links } from "../Lib/Screens";

/** The shortcuts shown when the app's icon is held down. */
const ACTIONS: QuickActions.Action[] = [
    {
        id: "fuel",
        title: "Log fuel",
        icon: Platform.OS === "ios" ? "symbol:fuelpump" : undefined,
        params: { href: Links.quick("fuel") },
    },
    {
        id: "maintenance",
        title: "Log maintenance",
        icon: Platform.OS === "ios" ? "symbol:wrench.and.screwdriver" : undefined,
        params: { href: Links.quick("maintenance") },
    },
    {
        id: "odometer",
        title: "Update odometer",
        icon: Platform.OS === "ios" ? "symbol:gauge" : undefined,
        params: { href: Links.quick("odometer") },
    },
];

/** The shortcut that launched the app stays set while it runs, so it is only followed once. */
let launched = false;

/**
 * Opens a shortcut's screen.
 * @param action The shortcut.
 */
const Follow = (action: QuickActions.Action): void => {
    const href = action.params?.href;
    if (typeof href === "string" && href.startsWith("/")) router.push(AsHref(href));
};

/**
 * Adds the app icon's shortcuts and opens the one pressed, including the one that launched the app.
 */
export const useQuickActions = (): void => {
    useEffect(() => {
        if (Platform.OS === "web") return;
        QuickActions.setItems(ACTIONS).catch((error) =>
            console.warn("The icon's shortcuts couldn't be set", error)
        );
        if (QuickActions.initial && !launched) Follow(QuickActions.initial);
        launched = true;
        const subscription = QuickActions.addListener(Follow);
        return () => subscription.remove();
    }, []);
};
