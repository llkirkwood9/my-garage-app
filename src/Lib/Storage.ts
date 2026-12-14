import { Storage } from "expo-sqlite/kv-store";

/** The keys the app keeps in device storage. */
export const StorageKeys = {
    settings: "settings",
};

/**
 * Reads a stored JSON value, synchronously so start-up and settings need no loading state.
 * @param key The key.
 * @returns The value, or null when none is stored or it can't be read.
 */
export const ReadStored = <T>(key: string): T | null => {
    try {
        const text = Storage.getItemSync(key);
        return text ? (JSON.parse(text) as T) : null;
    } catch {
        return null;
    }
};

/**
 * Stores a value as JSON.
 * @param key The key.
 * @param value The value.
 */
export const WriteStored = (key: string, value: unknown): void => {
    Storage.setItemSync(key, JSON.stringify(value));
};
