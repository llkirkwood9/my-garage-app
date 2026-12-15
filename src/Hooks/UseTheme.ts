import { colorScheme, useColorScheme } from "nativewind";
import { Appearance, Platform } from "react-native";
import type { ThemeChoice } from "../Models/Settings";
import { ReadSettings, SubscribeSettings } from "../Lib/SettingsStore";

/**
 * Sets the colour scheme. In a browser Tailwind's dark: classes apply only while the page has the
 * "dark" class, which NativeWind removes for "system"; so there the class follows the browser's
 * own preference by hand.
 * @param theme The saved theme.
 */
const SetScheme = (theme: ThemeChoice): void => {
    colorScheme.set(theme);
    if (Platform.OS === "web" && theme === "system") {
        const dark = Appearance.getColorScheme() === "dark";
        document.documentElement.classList.toggle("dark", dark);
    }
};

/**
 * Applies the saved theme, and again whenever settings are saved or, on "system", the device
 * switches between light and dark. Called once at start-up. NativeWind also sets the native
 * appearance, so switches, alerts and the status bar follow it.
 */
export const ApplyStoredTheme = (): void => {
    SetScheme(ReadSettings().theme);
    SubscribeSettings((settings) => SetScheme(settings.theme));
    if (Platform.OS === "web") {
        Appearance.addChangeListener(() => {
            const theme = ReadSettings().theme;
            if (theme === "system") SetScheme(theme);
        });
    }
};

/**
 * Whether dark styling applies right now.
 * @returns isDark.
 */
export const useTheme = () => {
    const { colorScheme: resolved } = useColorScheme();
    return { isDark: resolved === "dark" };
};
