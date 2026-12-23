import type { FuelLog } from "../Models/FuelLog";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { ValidateFuelLog } from "../Lib/FuelRules";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { RaiseOdometer } from "./VehicleServices";

type FuelRow = {
    Id: number;
    VehicleId: number;
    FillDate: string;
    Odometer: number;
    VolumeMilli: number;
    CostCents: number | null;
    FullTank: number;
    CreatedAt: string;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The fill-up.
 */
const ToFuelLog = (row: FuelRow): FuelLog => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    fillDate: row.FillDate,
    odometer: row.Odometer,
    volumeMilli: row.VolumeMilli,
    costCents: row.CostCents,
    fullTank: row.FullTank === 1,
    createdAt: row.CreatedAt,
});

//*** GET METHODS ***//

/**
 * A vehicle's fill-ups, highest odometer first.
 * @param vehicleId The vehicle.
 * @returns The fill-ups; empty on failure.
 */
export const GetFuelLogs = async (vehicleId: number): Promise<FuelLog[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<FuelRow>(
                "SELECT * FROM FuelLogs WHERE VehicleId = ? ORDER BY Odometer DESC, Id DESC",
                [vehicleId]
            );
            return rows.map(ToFuelLog);
        },
        [],
        "The fuel log couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates a fill-up, and raises the vehicle's odometer if this reading is higher.
 * @param log The fill-up; no id adds it.
 * @returns True when it was saved.
 */
export const SaveFuelLog = async (log: FuelLog): Promise<boolean> => {
    if (!log.vehicleId) return false;
    if (Rejected(ValidateFuelLog(log))) return false;

    let raised = false;
    const saved = await CallDb(async () => {
        await RunInTransaction(DB(), async (txn) => {
            const values = [
                log.fillDate!,
                log.odometer!,
                log.volumeMilli!,
                log.costCents ?? null,
                log.fullTank ? 1 : 0,
            ];
            if (log.id) {
                await txn.runAsync(
                    `UPDATE FuelLogs SET FillDate = ?, Odometer = ?, VolumeMilli = ?, CostCents = ?, FullTank = ?
                     WHERE Id = ?`,
                    [...values, log.id]
                );
            } else {
                await txn.runAsync(
                    `INSERT INTO FuelLogs (FillDate, Odometer, VolumeMilli, CostCents, FullTank, VehicleId, CreatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [...values, log.vehicleId!, NowStamp()]
                );
            }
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
 * Deletes a fill-up.
 * @param id The fill-up.
 * @returns True when it was deleted.
 */
export const DeleteFuelLog = async (id: number): Promise<boolean> => {
    const deleted = await CallDb(async () => {
        await DB().runAsync("DELETE FROM FuelLogs WHERE Id = ?", [id]);
        return true;
    }, false);
    if (deleted) await SyncNotifications();
    return deleted;
};
