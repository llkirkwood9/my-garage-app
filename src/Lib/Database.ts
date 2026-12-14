import { openDatabaseSync } from "expo-sqlite";
import type { SQLiteDatabase } from "expo-sqlite";

/**
 * Schema changes, in order. The database's user_version says how many have run; a new change is
 * appended, never edited once shipped. Tables and columns are PascalCase, as in the CFS database.
 */
const MIGRATIONS: string[] = [
    `
    CREATE TABLE Vehicles (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        Name TEXT NOT NULL DEFAULT '',
        Year INTEGER NULL,
        Make TEXT NOT NULL DEFAULT '',
        Model TEXT NOT NULL DEFAULT '',
        Trim TEXT NOT NULL DEFAULT '',
        Vin TEXT NOT NULL DEFAULT '',
        LicensePlate TEXT NOT NULL DEFAULT '',
        Odometer INTEGER NULL,
        Notes TEXT NOT NULL DEFAULT '',
        PhotoFileName TEXT NULL,
        CreatedAt TEXT NOT NULL
    );

    CREATE TABLE MaintenanceRecords (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        Title TEXT NOT NULL,
        Category TEXT NOT NULL DEFAULT '',
        ServiceDate TEXT NOT NULL,
        Odometer INTEGER NULL,
        CostCents INTEGER NULL,
        Shop TEXT NOT NULL DEFAULT '',
        Notes TEXT NOT NULL DEFAULT '',
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_MaintenanceRecords_VehicleId ON MaintenanceRecords(VehicleId);

    CREATE TABLE Reminders (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        Title TEXT NOT NULL,
        Notes TEXT NOT NULL DEFAULT '',
        DueDate TEXT NULL,
        DueOdometer INTEGER NULL,
        RepeatMonths INTEGER NULL,
        RepeatDistance INTEGER NULL,
        MileageAlerted INTEGER NOT NULL DEFAULT 0,
        CompletedAt TEXT NULL,
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_Reminders_VehicleId ON Reminders(VehicleId);

    CREATE TABLE Inspections (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        InspectionDate TEXT NOT NULL,
        Odometer INTEGER NULL,
        Inspector TEXT NOT NULL DEFAULT '',
        Notes TEXT NOT NULL DEFAULT '',
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_Inspections_VehicleId ON Inspections(VehicleId);

    CREATE TABLE InspectionItems (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        InspectionId INTEGER NOT NULL REFERENCES Inspections(Id) ON DELETE CASCADE,
        Name TEXT NOT NULL,
        Status TEXT NOT NULL DEFAULT 'NA',
        Notes TEXT NOT NULL DEFAULT '',
        FollowUpDays INTEGER NULL,
        FollowUpDate TEXT NULL,
        ResolvedAt TEXT NULL,
        SortOrder INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IX_InspectionItems_InspectionId ON InspectionItems(InspectionId);

    CREATE TABLE Attachments (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        OwnerType TEXT NOT NULL,
        OwnerId INTEGER NOT NULL,
        FileName TEXT NOT NULL,
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_Attachments_Owner ON Attachments(OwnerType, OwnerId);
    `,
];

let db: SQLiteDatabase | null = null;

/**
 * The app's one database, opened on first use.
 * @returns The open database.
 */
export const DB = (): SQLiteDatabase => {
    if (!db) {
        db = openDatabaseSync("my-garage.db");
        db.execSync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    }
    return db;
};

/**
 * Brings the schema up to date. Run once at start-up, before any screen reads.
 */
export const MigrateDatabase = async (): Promise<void> => {
    const database = DB();
    const row = await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    let version = row?.user_version ?? 0;
    while (version < MIGRATIONS.length) {
        const migration = MIGRATIONS[version];
        await database.withExclusiveTransactionAsync(async (txn) => {
            await txn.execAsync(migration);
        });
        version++;
        await database.execAsync(`PRAGMA user_version = ${version}`);
    }
};

/**
 * Now, as stored for CreatedAt and similar stamps: UTC ISO.
 * @returns The timestamp.
 */
export const NowStamp = (): string => new Date().toISOString();

/**
 * A comma-separated list of question marks for an IN clause.
 * @param count How many values.
 * @returns "?, ?, ?".
 */
export const Placeholders = (count: number): string => Array(count).fill("?").join(", ");
