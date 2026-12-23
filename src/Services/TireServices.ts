import type { TireLog, TireLogKind } from "../Models/TireLog";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { SortLogs, ValidateTireLog, WHEELS } from "../Lib/TireRules";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { RaiseOdometer } from "./VehicleServices";

type TireRow = {
    Id: number;
    VehicleId: number;
    LogDate: string;
    Odometer: number | null;
    Kind: TireLogKind;
    FrontLeftTread: number | null;
    FrontRightTread: number | null;
    RearLeftTread: number | null;
    RearRightTread: number | null;
    FrontLeftPressure: number | null;
    FrontRightPressure: number | null;
    RearLeftPressure: number | null;
    RearRightPressure: number | null;
    Notes: string;
    CreatedAt: string;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The tire log.
 */
const ToTireLog = (row: TireRow): TireLog => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    logDate: row.LogDate,
    odometer: row.Odometer,
    kind: row.Kind,
    wheels: {
        frontLeft: { tread: row.FrontLeftTread, pressure: row.FrontLeftPressure },
        frontRight: { tread: row.FrontRightTread, pressure: row.FrontRightPressure },
        rearLeft: { tread: row.RearLeftTread, pressure: row.RearLeftPressure },
        rearRight: { tread: row.RearRightTread, pressure: row.RearRightPressure },
    },
    notes: row.Notes,
    createdAt: row.CreatedAt,
});

//*** GET METHODS ***//

/**
 * A vehicle's tire logs, newest first.
 * @param vehicleId The vehicle.
 * @returns The logs; empty on failure.
 */
export const GetTireLogs = async (vehicleId: number): Promise<TireLog[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<TireRow>(
                "SELECT * FROM TireLogs WHERE VehicleId = ?",
                [vehicleId]
            );
            return SortLogs(rows.map(ToTireLog));
        },
        [],
        "The tire log couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates a tire log, and raises the vehicle's odometer if this reading is higher.
 * @param log The log; no id adds it.
 * @returns True when it was saved.
 */
export const SaveTireLog = async (log: TireLog): Promise<boolean> => {
    if (!log.vehicleId) return false;
    if (Rejected(ValidateTireLog(log))) return false;

    let raised = false;
    const saved = await CallDb(async () => {
        await RunInTransaction(DB(), async (txn) => {
            const values = [
                log.logDate!,
                log.odometer ?? null,
                log.kind ?? "Check",
                ...WHEELS.map(({ wheel }) => log.wheels?.[wheel].tread ?? null),
                ...WHEELS.map(({ wheel }) => log.wheels?.[wheel].pressure ?? null),
                log.notes ?? "",
            ];
            if (log.id)
                await txn.runAsync(
                    `UPDATE TireLogs SET LogDate = ?, Odometer = ?, Kind = ?,
                     FrontLeftTread = ?, FrontRightTread = ?, RearLeftTread = ?, RearRightTread = ?,
                     FrontLeftPressure = ?, FrontRightPressure = ?, RearLeftPressure = ?, RearRightPressure = ?,
                     Notes = ? WHERE Id = ?`,
                    [...values, log.id]
                );
            else
                await txn.runAsync(
                    `INSERT INTO TireLogs (LogDate, Odometer, Kind,
                     FrontLeftTread, FrontRightTread, RearLeftTread, RearRightTread,
                     FrontLeftPressure, FrontRightPressure, RearLeftPressure, RearRightPressure,
                     Notes, VehicleId, CreatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [...values, log.vehicleId!, NowStamp()]
                );
            raised = await RaiseOdometer(txn, log.vehicleId!, log.odometer);
        });
        return true;
    }, false);

    if (saved && raised) await CheckMileage(log.vehicleId);
    if (saved) await SyncNotifications();
    return saved;
};

//*** DELETE METHODS ***//

/**
 * Deletes a tire log.
 * @param id The log.
 * @returns True when it was deleted.
 */
export const DeleteTireLog = async (id: number): Promise<boolean> => {
    const deleted = await CallDb(async () => {
        await DB().runAsync("DELETE FROM TireLogs WHERE Id = ?", [id]);
        return true;
    }, false);
    if (deleted) await SyncNotifications();
    return deleted;
};
