import "../global.css";

import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Text from "../Components/Elements/Text";
import ToastHost from "../Components/Elements/ToastHost";
import { SettingsProvider } from "../Context/SettingsContext";
import { useNotificationLinks, useStartup } from "../Hooks/UseStartup";
import { useTheme } from "../Hooks/UseTheme";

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
            <View className="flex-1 items-center justify-center bg-zinc-100 p-8 dark:bg-zinc-900">
                <Text className="text-center">{error}</Text>
            </View>
        );
    }
    if (!ready) return null;

    return (
        <GestureHandlerRootView style={{ flex: 1 }}>
            <SettingsProvider>
                <Shell />
            </SettingsProvider>
        </GestureHandlerRootView>
    );
}

/** The navigator, themed to match - the native tab bar and headers follow light and dark. */
const Shell = () => {
    const { isDark } = useTheme();
    useNotificationLinks(true);

    const pushed = { headerShown: true, headerBackTitle: "Back" };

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
                    <Stack.Screen name="+not-found" options={pushed} />
                </Stack>
                <ToastHost />
            </View>
        </ThemeProvider>
    );
};
