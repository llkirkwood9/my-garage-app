import { openDatabaseAsync, openDatabaseSync } from "expo-sqlite";
import { Platform } from "react-native";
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
    // Deletes on a phone used to leave a vehicle's or inspection's rows behind; they go here.
    `
    CREATE TABLE FuelLogs (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        FillDate TEXT NOT NULL,
        Odometer INTEGER NOT NULL,
        VolumeMilli INTEGER NOT NULL,
        CostCents INTEGER NULL,
        FullTank INTEGER NOT NULL DEFAULT 1,
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_FuelLogs_VehicleId ON FuelLogs(VehicleId);

    DELETE FROM MaintenanceRecords WHERE VehicleId NOT IN (SELECT Id FROM Vehicles);
    DELETE FROM Reminders WHERE VehicleId NOT IN (SELECT Id FROM Vehicles);
    DELETE FROM Inspections WHERE VehicleId NOT IN (SELECT Id FROM Vehicles);
    DELETE FROM InspectionItems WHERE InspectionId NOT IN (SELECT Id FROM Inspections);
    DELETE FROM Attachments WHERE
        (OwnerType = 'Maintenance' AND OwnerId NOT IN (SELECT Id FROM MaintenanceRecords))
        OR (OwnerType = 'InspectionItem' AND OwnerId NOT IN (SELECT Id FROM InspectionItems));
    `,
    `
    CREATE TABLE Documents (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        Title TEXT NOT NULL,
        Notes TEXT NOT NULL DEFAULT '',
        ExpiryDate TEXT NULL,
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_Documents_VehicleId ON Documents(VehicleId);

    CREATE TABLE Specs (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        Name TEXT NOT NULL,
        Value TEXT NOT NULL DEFAULT '',
        SortOrder INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IX_Specs_VehicleId ON Specs(VehicleId);
    `,
    // The name an attached file was picked under; photos have none.
    `
    ALTER TABLE Attachments ADD COLUMN Name TEXT NOT NULL DEFAULT '';
    `,
    // Readings logged by themselves; the rest are dated by their record or inspection.
    `
    CREATE TABLE OdometerReadings (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        ReadingDate TEXT NOT NULL,
        Odometer INTEGER NOT NULL
    );
    CREATE INDEX IX_OdometerReadings_VehicleId ON OdometerReadings(VehicleId);

    ALTER TABLE Vehicles ADD COLUMN ArchivedAt TEXT NULL;
    ALTER TABLE Vehicles ADD COLUMN SaleDate TEXT NULL;
    ALTER TABLE Vehicles ADD COLUMN SalePriceCents INTEGER NULL;
    `,
    `
    CREATE TABLE MaintenanceItems (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        RecordId INTEGER NOT NULL REFERENCES MaintenanceRecords(Id) ON DELETE CASCADE,
        Name TEXT NOT NULL,
        Category TEXT NOT NULL DEFAULT '',
        CostCents INTEGER NULL,
        SortOrder INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IX_MaintenanceItems_RecordId ON MaintenanceItems(RecordId);

    ALTER TABLE MaintenanceRecords ADD COLUMN WarrantyDate TEXT NULL;
    ALTER TABLE MaintenanceRecords ADD COLUMN WarrantyOdometer INTEGER NULL;

    CREATE TABLE Expenses (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        Category TEXT NOT NULL,
        Title TEXT NOT NULL DEFAULT '',
        ExpenseDate TEXT NOT NULL,
        CostCents INTEGER NOT NULL,
        RepeatMonths INTEGER NULL,
        EndDate TEXT NULL,
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_Expenses_VehicleId ON Expenses(VehicleId);

    CREATE TABLE TireLogs (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        LogDate TEXT NOT NULL,
        Odometer INTEGER NULL,
        Kind TEXT NOT NULL DEFAULT 'Check',
        FrontLeftTread INTEGER NULL,
        FrontRightTread INTEGER NULL,
        RearLeftTread INTEGER NULL,
        RearRightTread INTEGER NULL,
        FrontLeftPressure INTEGER NULL,
        FrontRightPressure INTEGER NULL,
        RearLeftPressure INTEGER NULL,
        RearRightPressure INTEGER NULL,
        Notes TEXT NOT NULL DEFAULT '',
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_TireLogs_VehicleId ON TireLogs(VehicleId);

    CREATE TABLE Trips (
        Id INTEGER PRIMARY KEY AUTOINCREMENT,
        VehicleId INTEGER NOT NULL REFERENCES Vehicles(Id) ON DELETE CASCADE,
        TripDate TEXT NOT NULL,
        Purpose TEXT NOT NULL,
        StartOdometer INTEGER NOT NULL,
        EndOdometer INTEGER NOT NULL,
        Notes TEXT NOT NULL DEFAULT '',
        CreatedAt TEXT NOT NULL
    );
    CREATE INDEX IX_Trips_VehicleId ON Trips(VehicleId);
    `,
    // Fuel tracking was removed. Its readings still help estimate mileage, so they are kept; the
    // table is left alone, unused, rather than erasing what was logged.
    `
    INSERT INTO OdometerReadings (VehicleId, ReadingDate, Odometer)
    SELECT VehicleId, FillDate, Odometer FROM FuelLogs;
    `,
];

/** The schema this version of the app uses; a backup from a later one can't be restored. */
export const SCHEMA_VERSION = MIGRATIONS.length;

/** The app's first name, kept so that existing data is still found. */
const DATABASE_NAME = "my-garage.db";

const web = Platform.OS === "web";

/** WAL suits the phone's file system; the browser's storage keeps its own journal. */
const OPEN_PRAGMAS = web
    ? "PRAGMA foreign_keys = ON;"
    : "PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;";

let db: SQLiteDatabase | null = null;

/**
 * The app's one database. On a phone it opens on first use; in a browser MigrateDatabase opens
 * it at start-up, because opening it synchronously there needs a cross-origin isolated page.
 * @returns The open database.
 */
export const DB = (): SQLiteDatabase => {
    if (!db) {
        if (web) throw new Error("The database is opened at start-up.");
        db = openDatabaseSync(DATABASE_NAME);
        db.execSync(OPEN_PRAGMAS);
    }
    return db;
};

/**
 * Runs work in one transaction: all of it is saved, or none. On a phone it gets its own
 * connection so nothing else slips in; the browser has a single connection, where the plain
 * transaction is the same thing.
 * @param database The database.
 * @param task The work, given the database to run it on.
 */
export const RunInTransaction = async (
    database: SQLiteDatabase,
    task: (txn: SQLiteDatabase) => Promise<void>
): Promise<void> => {
    if (web) {
        await database.withTransactionAsync(() => task(database));
        return;
    }
    await database.withExclusiveTransactionAsync(async (txn) => {
        // Foreign keys are off on a new connection and can't be turned on inside a transaction, so
        // step out of the empty one to do it. Without them, deletes don't cascade.
        await txn.execAsync("COMMIT; PRAGMA foreign_keys = ON; BEGIN;");
        await task(txn);
    });
};

/**
 * Opens the database if it isn't yet and brings the schema up to date. Run once at start-up,
 * before any screen reads.
 */
export const MigrateDatabase = async (): Promise<void> => {
    if (!db) {
        const opened = await openDatabaseAsync(DATABASE_NAME);
        await opened.execAsync(OPEN_PRAGMAS);
        db = opened;
    }
    const database = db;
    const row = await database.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
    let version = row?.user_version ?? 0;
    while (version < MIGRATIONS.length) {
        const migration = MIGRATIONS[version];
        await RunInTransaction(database, async (txn) => {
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
