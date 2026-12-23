import { Storage as SQLiteStorage } from "expo-sqlite/kv-store";
import { Platform } from "react-native";

/** The keys the app keeps in device storage. */
export const StorageKeys = {
    settings: "settings",
    lastBackup: "lastBackup",
    snoozed: "snoozed",
};

/**
 * Synchronous key-value storage: SQLite's on a phone, the browser's own on the web, where
 * SQLite's synchronous calls need a cross-origin isolated page.
 */
const Store: {
    getItemSync: (key: string) => string | null;
    setItemSync: (key: string, value: string) => void;
} =
    Platform.OS === "web"
        ? {
              getItemSync: (key) => window.localStorage.getItem(key),
              setItemSync: (key, value) => window.localStorage.setItem(key, value),
          }
        : SQLiteStorage;

/**
 * Reads a stored JSON value, synchronously so start-up and settings need no loading state.
 * @param key The key.
 * @returns The value, or null when none is stored or it can't be read.
 */
export const ReadStored = <T>(key: string): T | null => {
    try {
        const text = Store.getItemSync(key);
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
    Store.setItemSync(key, JSON.stringify(value));
};
