import "../global.css";

import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Platform, Pressable, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import AppLock from "../Components/Elements/AppLock";
import Icon from "../Components/Elements/Icon";
import Text from "../Components/Elements/Text";
import ToastHost from "../Components/Elements/ToastHost";
import { SettingsProvider } from "../Context/SettingsContext";
import { useQuickActions } from "../Hooks/UseQuickActions";
import { useNotificationLinks, useStartup } from "../Hooks/UseStartup";
import { useTheme } from "../Hooks/UseTheme";
import { AsHref, Links, RouteId } from "../Lib/Screens";
import { APP_VERSION } from "../Lib/Version";

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * The app shell: settings for every screen, the theme, and toasts over everything. Nothing draws
 * until the database is ready.
 */
export default function RootLayout() {
    const { ready, error } = useStartup();

    useEffect(() => {
        if (ready || error) SplashScreen.hideAsync().catch(() => undefined);
    }, [ready, error]);

    if (error) {
        return (
            <View className="flex-1 items-center justify-center gap-2 bg-zinc-100 p-8 dark:bg-zinc-900">
                <Text className="text-center">{error}</Text>
                <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                    Version {APP_VERSION}
                </Text>
            </View>
        );
    }
    if (!ready) return null;

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SettingsProvider>
                <AppLock>
                    <Shell />
                </AppLock>
            </SettingsProvider>
        </GestureHandlerRootView>
    );
}

/** The navigator, themed to match - the native tab bar and headers follow light and dark. */
const Shell = () => {
    const { isDark } = useTheme();
    useNotificationLinks(true);
    useQuickActions();

    // A page opened straight from its address on the web (reloaded, bookmarked, shared) has
    // nothing under it to go back to, so its header gets a back arrow to the screen above it.
    const pushed = ({
        navigation,
        route,
    }: {
        navigation: { canGoBack: () => boolean };
        route: { name: string; params?: object };
    }) => ({
        headerShown: true,
        // iOS 26 headers are see-through by default; a solid one keeps the page starting below it.
        headerTransparent: false,
        headerBackTitle: "Back",
        headerLeft:
            Platform.OS === "web" && !navigation.canGoBack()
                ? () => <UpButton href={ParentPath(route.name, route.params)} isDark={isDark} />
                : undefined,
    });

    return (
        <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
            <View className="flex-1 bg-zinc-100 dark:bg-zinc-900">
                <StatusBar style={isDark ? "light" : "dark"} />
                <Stack
                    screenOptions={{
                        headerShown: false,
                        contentStyle: { backgroundColor: isDark ? "#18181b" : "#f4f4f5" },
                    }}
                >
                    <Stack.Screen name="index" />
                    <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
                    <Stack.Screen name="vehicles/[vehicleId]/index" options={pushed} />
                    <Stack.Screen
                        name="vehicles/[vehicleId]/maintenance/[recordId]"
                        options={pushed}
                    />
                    <Stack.Screen
                        name="vehicles/[vehicleId]/inspections/[inspectionId]"
                        options={pushed}
                    />
                    <Stack.Screen name="vehicles/[vehicleId]/fuel" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/costs" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/documents/index" options={pushed} />
                    <Stack.Screen
                        name="vehicles/[vehicleId]/documents/[documentId]"
                        options={pushed}
                    />
                    <Stack.Screen name="vehicles/[vehicleId]/specs" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/schedule" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/archive" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/tires" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/trips" options={pushed} />
                    <Stack.Screen name="vehicles/[vehicleId]/recalls" options={pushed} />
                    <Stack.Screen name="search" options={pushed} />
                    <Stack.Screen name="quick/[action]" options={pushed} />
                    <Stack.Screen name="+not-found" options={pushed} />
                </Stack>
                <ToastHost />
            </View>
        </ThemeProvider>
    );
};

/**
 * The screen above a pushed one: a vehicle's page for its records, the garage for a vehicle.
 * @param routeName The pushed screen's route.
 * @param params Its parameters.
 * @returns The path to go up to.
 */
const ParentPath = (routeName: string, params?: object): string => {
    const vehicleId = RouteId((params as { vehicleId?: string } | undefined)?.vehicleId);
    if (routeName === "vehicles/[vehicleId]/index" || vehicleId === null) return Links.garage;
    if (routeName.endsWith("[documentId]")) return Links.documents(vehicleId);
    return Links.vehicle(vehicleId);
};

/** A header back arrow that replaces the page with the one above it. */
const UpButton = ({ href, isDark }: { href: string; isDark: boolean }) => (
    <Pressable
        onPress={() => router.replace(AsHref(href))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        className="ml-2 h-10 w-10 items-center justify-center rounded-full"
    >
        <Icon
            icon="fa-solid fa-arrow-left"
            className={isDark ? "text-lg text-zinc-100" : "text-lg text-zinc-900"}
        />
    </Pressable>
);
