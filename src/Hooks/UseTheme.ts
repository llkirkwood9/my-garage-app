import { colorScheme, useColorScheme } from "nativewind";
import { ReadSettings, SubscribeSettings } from "../Lib/SettingsStore";

/**
 * Applies the saved theme, and again whenever settings are saved. Called once at start-up.
 * NativeWind also sets the native appearance, so switches, alerts and the status bar follow it.
 */
export const ApplyStoredTheme = (): void => {
    colorScheme.set(ReadSettings().theme);
    SubscribeSettings((settings) => colorScheme.set(settings.theme));
};

/**
 * Whether dark styling applies right now.
 * @returns isDark.
 */
export const useTheme = () => {
    const { colorScheme: resolved } = useColorScheme();
    return { isDark: resolved === "dark" };
};
