import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { Settings } from "../Models/Settings";
import { ReadSettings, SubscribeSettings } from "../Lib/SettingsStore";

const SettingsContext = createContext<Required<Settings> | null>(null);

type Props = {
    children: ReactNode;
};

/**
 * Gives every screen the device's settings, updated whenever they are saved.
 */
export const SettingsProvider = ({ children }: Props) => {
    const [settings, setSettings] = useState<Required<Settings>>(ReadSettings);

    useEffect(() => SubscribeSettings(setSettings), []);

    return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
};

/**
 * The current settings.
 * @returns Every setting.
 */
export const useSettings = (): Required<Settings> => {
    const settings = useContext(SettingsContext);
    if (!settings) throw new Error("useSettings must be used inside SettingsProvider.");
    return settings;
};
