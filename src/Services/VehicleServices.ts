import type { SQLiteDatabase } from "expo-sqlite";
import type { Vehicle } from "../Models/Vehicle";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { DeletePhotoFiles, PhotoUri } from "../Lib/Photos";
import { ValidateVehicle } from "../Lib/VehicleRules";
import { DeleteAttachmentsFor } from "./AttachmentServices";
import { CheckMileage, SyncNotifications } from "./NotificationServices";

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
    lastServiceDate: row.LastServiceDate,
});

/**
 * Raises a vehicle's odometer to a new reading, never lowering it, so the vehicle always shows
 * the highest reading logged anywhere.
 * @param db The database or transaction.
 * @param vehicleId The vehicle.
 * @param reading The new reading, if any.
 * @returns True when the odometer went up.
 */
export const RaiseOdometer = async (
    db: SQLiteDatabase,
    vehicleId: number,
    reading: number | null | undefined
): Promise<boolean> => {
    if (reading === null || reading === undefined) return false;
    const result = await db.runAsync(
        "UPDATE Vehicles SET Odometer = ? WHERE Id = ? AND (Odometer IS NULL OR Odometer < ?)",
        [reading, vehicleId, reading]
    );
    return result.changes > 0;
};

//*** GET METHODS ***//

/**
 * Every vehicle, by name, with the date of its latest maintenance.
 * @returns The vehicles; empty on failure.
 */
export const GetVehicles = async (): Promise<(Vehicle & { lastServiceDate?: string | null })[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<VehicleRow>(
                `SELECT v.*, (SELECT MAX(ServiceDate) FROM MaintenanceRecords m WHERE m.VehicleId = v.Id) AS LastServiceDate
                 FROM Vehicles v ORDER BY v.CreatedAt`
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
        return GetVehicle(result.lastInsertRowId);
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
        if (before.PhotoFileName && before.PhotoFileName !== vehicle.photoFileName)
            DeletePhotoFiles([before.PhotoFileName]);
        return GetVehicle(vehicle.id!);
    }, null);
    if (saved) await CheckMileage(saved.id!);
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
    const raised = await CallDb(() => RaiseOdometer(DB(), vehicleId, reading), null);
    if (raised === null) return false;
    if (!raised) {
        Rejected("That's not higher than the current reading. Use Edit to correct it.");
        return false;
    }
    await CheckMileage(vehicleId);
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
