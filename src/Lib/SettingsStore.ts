import type { Settings } from "../Models/Settings";
import { Limits } from "./Limits";
import { ReadStored, StorageKeys, WriteStored } from "./Storage";

/** What a new install starts with. */
export const DEFAULT_SETTINGS: Required<Settings> = {
    yellowFollowUpDays: 30,
    redFollowUpDays: 7,
    reminderLeadDays: 7,
    reminderLeadDistance: 500,
    notifyHour: 9,
    distanceUnit: "mi",
    theme: "system",
    appLock: false,
};

type Listener = (settings: Required<Settings>) => void;
let listeners: Listener[] = [];

/**
 * The saved settings, with defaults for anything never set.
 * @returns Every setting.
 */
export const ReadSettings = (): Required<Settings> => ({
    ...DEFAULT_SETTINGS,
    ...(ReadStored<Settings>(StorageKeys.settings) ?? {}),
});

/**
 * Checks settings before they are saved.
 * @param settings The settings.
 * @returns The problem, or null when they are fine.
 */
export const ValidateSettings = (settings: Required<Settings>): string | null => {
    const days = [settings.yellowFollowUpDays, settings.redFollowUpDays, settings.reminderLeadDays];
    if (days.some((d) => !Number.isInteger(d) || d < 0 || d > Limits.days))
        return `Days must be whole numbers from 0 to ${Limits.days}.`;
    if (settings.yellowFollowUpDays < 1 || settings.redFollowUpDays < 1)
        return "Follow-ups must be at least 1 day after the inspection.";
    if (
        !Number.isInteger(settings.reminderLeadDistance) ||
        settings.reminderLeadDistance < 0 ||
        settings.reminderLeadDistance > Limits.odometer
    )
        return "The distance warning must be a whole number.";
    if (
        !Number.isInteger(settings.notifyHour) ||
        settings.notifyHour < 0 ||
        settings.notifyHour > 23
    )
        return "Pick an hour between 0 and 23.";
    return null;
};

/**
 * Saves settings and tells everyone listening.
 * @param settings The full set.
 */
export const WriteSettings = (settings: Required<Settings>): void => {
    WriteStored(StorageKeys.settings, settings);
    listeners.forEach((listener) => listener(settings));
};

/**
 * Hears about every save.
 * @param listener Called with the new settings.
 * @returns An unsubscribe function.
 */
export const SubscribeSettings = (listener: Listener): (() => void) => {
    listeners.push(listener);
    return () => {
        listeners = listeners.filter((l) => l !== listener);
    };
};
