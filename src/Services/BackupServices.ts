import { BackupProblem, OpenPickedBackup, ShareBackup } from "../Lib/Backup";
import type { BackupRow, OpenBackup } from "../Lib/Backup";
import { CallDb } from "../Lib/CallDb";
import { DB, Placeholders, RunInTransaction, SCHEMA_VERSION } from "../Lib/Database";
import { Today } from "../Lib/Format";
import { DeleteUnusedPhotos, RestorePhoto } from "../Lib/Photos";
import {
    DEFAULT_SETTINGS,
    ReadSettings,
    ValidateSettings,
    WriteSettings,
} from "../Lib/SettingsStore";
import { ReadStored, StorageKeys, WriteStored } from "../Lib/Storage";
import { Toast } from "../Lib/Toast";
import type { Settings } from "../Models/Settings";
import { LoadPhotoNamesInUse } from "./AttachmentServices";
import { SyncNotifications } from "./NotificationServices";

/** Every table, each after the ones it refers to. A new table must be added here. */
const TABLES = [
    "Vehicles",
    "MaintenanceRecords",
    "MaintenanceItems",
    "FuelLogs",
    "OdometerReadings",
    "Expenses",
    "TireLogs",
    "Trips",
    "Reminders",
    "Inspections",
    "InspectionItems",
    "Documents",
    "Specs",
    "Attachments",
];

//*** GET METHODS ***//

/**
 * Makes a backup of everything, photos and settings included, for the user to save somewhere.
 * @returns True when it was made.
 */
export const CreateBackup = async (): Promise<boolean> =>
    CallDb(
        async () => {
            const db = DB();
            const tables: Record<string, BackupRow[]> = {};
            for (const table of TABLES)
                tables[table] = await db.getAllAsync<BackupRow>(`SELECT * FROM ${table}`);
            const shared = await ShareBackup(
                { version: SCHEMA_VERSION, date: Today(), tables, settings: ReadSettings() },
                [...(await LoadPhotoNamesInUse(db))],
                `Wrenchkeeper-${Today()}`
            );
            if (shared) WriteStored(StorageKeys.lastBackup, Today());
            else Toast.Warning("Sharing isn't available on this device.");
            return shared;
        },
        false,
        "The backup couldn't be made. Try again."
    );

/**
 * The day of the last backup.
 * @returns yyyy-mm-dd, or null when there hasn't been one.
 */
export const LastBackup = (): string | null => ReadStored<string>(StorageKeys.lastBackup);

/**
 * Lets the user pick a backup and checks this version of the app can restore it.
 * @returns The backup, or null when none was picked or it can't be used.
 */
export const PickBackup = async (): Promise<OpenBackup | null> =>
    CallDb(
        async () => {
            try {
                const backup = await OpenPickedBackup();
                if (backup && backup.data.version > SCHEMA_VERSION) {
                    backup.close();
                    throw new BackupProblem("That backup is from a newer version of Wrenchkeeper.");
                }
                return backup;
            } catch (error) {
                if (!(error instanceof BackupProblem)) throw error;
                Toast.Warning(error.message);
                return null;
            }
        },
        null,
        "The backup couldn't be opened. Try again."
    );

//*** PUT METHODS ***//

/**
 * Replaces everything in the app with a backup. The photos are copied first and the tables are
 * replaced in one transaction, so if anything fails the app keeps what it had.
 * @param backup The backup; closed afterwards.
 * @returns True when it was restored.
 */
export const RestoreBackup = async (backup: OpenBackup): Promise<boolean> => {
    const restored = await CallDb(
        async () => {
            await backup.eachPhoto(RestorePhoto);
            await RunInTransaction(DB(), async (txn) => {
                for (const table of [...TABLES].reverse())
                    await txn.runAsync(`DELETE FROM ${table}`);
                for (const table of TABLES) {
                    // Only columns this version has: names from the file never reach the SQL.
                    const known = await txn.getAllAsync<{ name: string }>(
                        `PRAGMA table_info(${table})`
                    );
                    for (const row of backup.data.tables[table] ?? []) {
                        const columns = known.map((c) => c.name).filter((name) => name in row);
                        await txn.runAsync(
                            `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${Placeholders(columns.length)})`,
                            columns.map((name) => row[name])
                        );
                    }
                }
            });
            return true;
        },
        false,
        "The backup couldn't be restored. Nothing was changed."
    );
    backup.close();
    if (!restored) return false;
    // What the app holds now was last backed up when that file was made.
    WriteStored(StorageKeys.lastBackup, backup.data.date);

    // Put-off notifications were about what has just been replaced.
    WriteStored(StorageKeys.snoozed, []);
    const settings = KnownSettings(backup.data.settings);
    if (ValidateSettings(settings) === null) WriteSettings(settings);
    await CallDb(async () => DeleteUnusedPhotos(await LoadPhotoNamesInUse(DB())), undefined);
    await SyncNotifications();
    return true;
};

/**
 * The settings from a backup, with the default for any this version doesn't recognise.
 * @param saved The backup's settings.
 * @returns Every setting.
 */
const KnownSettings = (saved?: Settings): Required<Settings> => {
    const merged = { ...DEFAULT_SETTINGS, ...saved };
    return {
        ...merged,
        // The lock belongs to this device, so a backup neither sets nor removes it.
        appLock: ReadSettings().appLock,
        distanceUnit: merged.distanceUnit === "km" ? "km" : "mi",
        theme: merged.theme === "light" || merged.theme === "dark" ? merged.theme : "system",
    };
};
