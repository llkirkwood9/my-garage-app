import type { SQLiteDatabase } from "expo-sqlite";
import type { Vehicle } from "../Models/Vehicle";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { Today } from "../Lib/Format";
import { DeletePhotoFiles, PhotoUri } from "../Lib/Photos";
import { ValidateSale, ValidateVehicle } from "../Lib/VehicleRules";
import { ClearSnoozed } from "../Lib/Snooze";
import type { Reading } from "../Lib/MileageRules";
import { DeleteAttachmentsFor } from "./AttachmentServices";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { LoadReadings } from "./Queries";

type VehicleRow = {
    Id: number;
    Name: string;
    Year: number | null;
    Make: string;
    Model: string;
    Trim: string;
    Vin: string;
    LicensePlate: string;
    Odometer: number | null;
    Notes: string;
    PhotoFileName: string | null;
    CreatedAt: string;
    ArchivedAt: string | null;
    SaleDate: string | null;
    SalePriceCents: number | null;
    LastServiceDate?: string | null;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The vehicle.
 */
const ToVehicle = (row: VehicleRow): Vehicle & { lastServiceDate?: string | null } => ({
    id: row.Id,
    name: row.Name,
    year: row.Year,
    make: row.Make,
    model: row.Model,
    trim: row.Trim,
    vin: row.Vin,
    licensePlate: row.LicensePlate,
    odometer: row.Odometer,
    notes: row.Notes,
    photoFileName: row.PhotoFileName,
    photoUri: row.PhotoFileName ? PhotoUri(row.PhotoFileName) : null,
    createdAt: row.CreatedAt,
    archivedAt: row.ArchivedAt,
    saleDate: row.SaleDate,
    salePriceCents: row.SalePriceCents,
    lastServiceDate: row.LastServiceDate,
});

/**
 * Keeps a reading logged by itself with its date, for estimating how far the vehicle is driven.
 * @param db The database or transaction.
 * @param vehicleId The vehicle.
 * @param odometer The reading.
 * @param date yyyy-mm-dd it was taken.
 */
const LogReading = async (
    db: SQLiteDatabase,
    vehicleId: number,
    odometer: number,
    date: string
): Promise<void> => {
    await db.runAsync(
        "INSERT INTO OdometerReadings (VehicleId, ReadingDate, Odometer) VALUES (?, ?, ?)",
        [vehicleId, date, odometer]
    );
};

/**
 * Raises a vehicle's odometer to a new reading, never lowering it, so the vehicle always shows
 * the highest reading logged anywhere.
 * @param db The database or transaction.
 * @param vehicleId The vehicle.
 * @param reading The new reading, if any.
 * @param loggedOn yyyy-mm-dd it was taken, for a reading that no dated record holds.
 * @returns True when the odometer went up.
 */
export const RaiseOdometer = async (
    db: SQLiteDatabase,
    vehicleId: number,
    reading: number | null | undefined,
    loggedOn?: string
): Promise<boolean> => {
    if (reading === null || reading === undefined) return false;
    const result = await db.runAsync(
        "UPDATE Vehicles SET Odometer = ? WHERE Id = ? AND (Odometer IS NULL OR Odometer < ?)",
        [reading, vehicleId, reading]
    );
    const raised = result.changes > 0;
    if (raised) ClearSnoozed(`odometer:${vehicleId}`);
    if (raised && loggedOn) await LogReading(db, vehicleId, reading, loggedOn);
    return raised;
};

//*** GET METHODS ***//

/**
 * The vehicles in the garage, oldest first, with the date of their latest maintenance.
 * @param archived The archived ones instead.
 * @returns The vehicles; empty on failure.
 */
export const GetVehicles = async (
    archived = false
): Promise<(Vehicle & { lastServiceDate?: string | null })[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<VehicleRow>(
                `SELECT v.*, (SELECT MAX(ServiceDate) FROM MaintenanceRecords m WHERE m.VehicleId = v.Id) AS LastServiceDate
                 FROM Vehicles v WHERE v.ArchivedAt IS ${archived ? "NOT NULL" : "NULL"} ORDER BY v.CreatedAt`
            );
            return rows.map(ToVehicle);
        },
        [],
        "Your vehicles couldn't be loaded."
    );

/**
 * One vehicle.
 * @param id The vehicle.
 * @returns The vehicle, or null when it doesn't exist or can't be read.
 */
export const GetVehicle = async (id: number): Promise<Vehicle | null> =>
    CallDb(
        async () => {
            const row = await DB().getFirstAsync<VehicleRow>(
                "SELECT * FROM Vehicles WHERE Id = ?",
                [id]
            );
            return row ? ToVehicle(row) : null;
        },
        null,
        "The vehicle couldn't be loaded."
    );

/**
 * A vehicle's dated odometer readings, wherever they were logged.
 * @param vehicleId The vehicle.
 * @returns The readings; empty on failure.
 */
export const GetReadings = async (vehicleId: number): Promise<Reading[]> =>
    CallDb(
        async () => (await LoadReadings(DB(), vehicleId)).get(vehicleId) ?? [],
        [],
        "The odometer readings couldn't be loaded."
    );

//*** POST METHODS ***//

/**
 * Adds a vehicle.
 * @param vehicle The vehicle.
 * @returns The saved vehicle, or null when it was rejected or failed.
 */
export const AddVehicle = async (vehicle: Vehicle): Promise<Vehicle | null> => {
    if (Rejected(ValidateVehicle(vehicle))) return null;
    return CallDb(async () => {
        const result = await DB().runAsync(
            `INSERT INTO Vehicles (Name, Year, Make, Model, Trim, Vin, LicensePlate, Odometer, Notes, PhotoFileName, CreatedAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                vehicle.name?.trim() ?? "",
                vehicle.year ?? null,
                vehicle.make?.trim() ?? "",
                vehicle.model?.trim() ?? "",
                vehicle.trim?.trim() ?? "",
                vehicle.vin?.trim().toUpperCase() ?? "",
                vehicle.licensePlate?.trim().toUpperCase() ?? "",
                vehicle.odometer ?? null,
                vehicle.notes ?? "",
                vehicle.photoFileName ?? null,
                NowStamp(),
            ]
        );
        const id = result.lastInsertRowId;
        if (typeof vehicle.odometer === "number")
            await LogReading(DB(), id, vehicle.odometer, Today());
        return GetVehicle(id);
    }, null);
};

//*** PATCH METHODS ***//

/**
 * Saves changes to a vehicle. A replaced photo's old file is deleted. An odometer reading may be
 * corrected down here, unlike everywhere else.
 * @param vehicle The vehicle, with its id.
 * @returns The saved vehicle, or null when it was rejected or failed.
 */
export const UpdateVehicle = async (vehicle: Vehicle): Promise<Vehicle | null> => {
    if (!vehicle.id) return null;
    if (Rejected(ValidateVehicle(vehicle))) return null;
    const saved = await CallDb(async () => {
        const db = DB();
        const before = await db.getFirstAsync<VehicleRow>("SELECT * FROM Vehicles WHERE Id = ?", [
            vehicle.id!,
        ]);
        if (!before) return null;
        await db.runAsync(
            `UPDATE Vehicles SET Name = ?, Year = ?, Make = ?, Model = ?, Trim = ?, Vin = ?, LicensePlate = ?,
             Odometer = ?, Notes = ?, PhotoFileName = ? WHERE Id = ?`,
            [
                vehicle.name?.trim() ?? "",
                vehicle.year ?? null,
                vehicle.make?.trim() ?? "",
                vehicle.model?.trim() ?? "",
                vehicle.trim?.trim() ?? "",
                vehicle.vin?.trim().toUpperCase() ?? "",
                vehicle.licensePlate?.trim().toUpperCase() ?? "",
                vehicle.odometer ?? null,
                vehicle.notes ?? "",
                vehicle.photoFileName ?? null,
                vehicle.id!,
            ]
        );
        const odometer = vehicle.odometer ?? null;
        if (odometer !== before.Odometer) {
            // Readings above a corrected odometer were the mistake.
            await db.runAsync("DELETE FROM OdometerReadings WHERE VehicleId = ? AND Odometer > ?", [
                vehicle.id!,
                odometer ?? -1,
            ]);
            if (odometer !== null) await LogReading(db, vehicle.id!, odometer, Today());
        }
        if (before.PhotoFileName && before.PhotoFileName !== vehicle.photoFileName)
            DeletePhotoFiles([before.PhotoFileName]);
        return GetVehicle(vehicle.id!);
    }, null);
    if (saved) {
        await CheckMileage(saved.id!);
        await SyncNotifications();
    }
    return saved;
};

/**
 * Logs a new odometer reading. It only ever goes up; a lower reading is refused here (use Edit to
 * correct a mistake).
 * @param vehicleId The vehicle.
 * @param reading The reading.
 * @returns True when it was saved.
 */
export const UpdateOdometer = async (vehicleId: number, reading: number): Promise<boolean> => {
    const raised = await CallDb(() => RaiseOdometer(DB(), vehicleId, reading, Today()), null);
    if (raised === null) return false;
    if (!raised) {
        Rejected("That's not higher than the current reading. Use Edit to correct it.");
        return false;
    }
    await CheckMileage(vehicleId);
    await SyncNotifications();
    return true;
};

/** What a vehicle was sold for, and when. */
export type Sale = {
    saleDate: string;
    salePriceCents: number | null;
    /** The reading when sold; raises the vehicle's. */
    odometer: number | null;
};

/**
 * Takes a vehicle out of the garage and stops its notifications, keeping its history. Used again
 * on an archived vehicle, it changes the sale details.
 * @param vehicle The vehicle.
 * @param sale The sale, or null when it wasn't sold.
 * @returns True when it was archived.
 */
export const ArchiveVehicle = async (vehicle: Vehicle, sale: Sale | null): Promise<boolean> => {
    if (Rejected(sale && ValidateSale(sale, vehicle.odometer))) return false;
    const saved = await CallDb(async () => {
        await RunInTransaction(DB(), async (txn) => {
            await txn.runAsync(
                "UPDATE Vehicles SET ArchivedAt = ?, SaleDate = ?, SalePriceCents = ? WHERE Id = ?",
                [
                    vehicle.archivedAt ?? Today(),
                    sale?.saleDate ?? null,
                    sale?.salePriceCents ?? null,
                    vehicle.id!,
                ]
            );
            if (sale) await RaiseOdometer(txn, vehicle.id!, sale.odometer, sale.saleDate);
        });
        return true;
    }, false);
    if (saved) await SyncNotifications();
    return saved;
};

/**
 * Puts an archived vehicle back in the garage, dropping its sale details.
 * @param id The vehicle.
 * @returns True when it was restored.
 */
export const UnarchiveVehicle = async (id: number): Promise<boolean> => {
    const saved = await CallDb(async () => {
        await DB().runAsync(
            "UPDATE Vehicles SET ArchivedAt = NULL, SaleDate = NULL, SalePriceCents = NULL WHERE Id = ?",
            [id]
        );
        return true;
    }, false);
    if (!saved) return false;
    await CheckMileage(id);
    await SyncNotifications();
    return true;
};

//*** DELETE METHODS ***//

/**
 * Deletes a vehicle with everything logged for it, photos included.
 * @param id The vehicle.
 * @returns True when it was deleted.
 */
export const DeleteVehicle = async (id: number): Promise<boolean> => {
    const files = await CallDb(async () => {
        const db = DB();
        let removed: string[] = [];
        await RunInTransaction(db, async (txn) => {
            const vehicle = await txn.getFirstAsync<VehicleRow>(
                "SELECT * FROM Vehicles WHERE Id = ?",
                [id]
            );
            const records = await txn.getAllAsync<{ Id: number }>(
                "SELECT Id FROM MaintenanceRecords WHERE VehicleId = ?",
                [id]
            );
            const items = await txn.getAllAsync<{ Id: number }>(
                "SELECT it.Id FROM InspectionItems it JOIN Inspections i ON i.Id = it.InspectionId WHERE i.VehicleId = ?",
                [id]
            );
            const documents = await txn.getAllAsync<{ Id: number }>(
                "SELECT Id FROM Documents WHERE VehicleId = ?",
                [id]
            );
            removed = [
                ...(await DeleteAttachmentsFor(
                    txn,
                    "Document",
                    documents.map((d) => d.Id)
                )),
                ...(await DeleteAttachmentsFor(
                    txn,
                    "Maintenance",
                    records.map((r) => r.Id)
                )),
                ...(await DeleteAttachmentsFor(
                    txn,
                    "InspectionItem",
                    items.map((i) => i.Id)
                )),
                ...(vehicle?.PhotoFileName ? [vehicle.PhotoFileName] : []),
            ];
            await txn.runAsync("DELETE FROM Vehicles WHERE Id = ?", [id]);
        });
        return removed;
    }, null);
    if (files === null) return false;
    DeletePhotoFiles(files);
    await SyncNotifications();
    return true;
};
