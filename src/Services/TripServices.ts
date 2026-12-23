import type { Trip, TripPurpose } from "../Models/Trip";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { ValidateTrip } from "../Lib/TripRules";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { RaiseOdometer } from "./VehicleServices";

type TripRow = {
    Id: number;
    VehicleId: number;
    TripDate: string;
    Purpose: TripPurpose;
    StartOdometer: number;
    EndOdometer: number;
    Notes: string;
    CreatedAt: string;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The trip.
 */
const ToTrip = (row: TripRow): Trip => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    tripDate: row.TripDate,
    purpose: row.Purpose,
    startOdometer: row.StartOdometer,
    endOdometer: row.EndOdometer,
    notes: row.Notes,
    createdAt: row.CreatedAt,
});

//*** GET METHODS ***//

/**
 * A vehicle's trips, newest first.
 * @param vehicleId The vehicle.
 * @returns The trips; empty on failure.
 */
export const GetTrips = async (vehicleId: number): Promise<Trip[]> =>
    CallDb(
        async () =>
            (
                await DB().getAllAsync<TripRow>(
                    "SELECT * FROM Trips WHERE VehicleId = ? ORDER BY TripDate DESC, EndOdometer DESC",
                    [vehicleId]
                )
            ).map(ToTrip),
        [],
        "The trips couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates a trip, and raises the vehicle's odometer if it ended higher.
 * @param trip The trip; no id adds it.
 * @returns True when it was saved.
 */
export const SaveTrip = async (trip: Trip): Promise<boolean> => {
    if (!trip.vehicleId) return false;
    if (Rejected(ValidateTrip(trip))) return false;

    let raised = false;
    const saved = await CallDb(async () => {
        await RunInTransaction(DB(), async (txn) => {
            const values = [
                trip.tripDate!,
                trip.purpose!,
                trip.startOdometer!,
                trip.endOdometer!,
                trip.notes?.trim() ?? "",
            ];
            if (trip.id)
                await txn.runAsync(
                    "UPDATE Trips SET TripDate = ?, Purpose = ?, StartOdometer = ?, EndOdometer = ?, Notes = ? WHERE Id = ?",
                    [...values, trip.id]
                );
            else
                await txn.runAsync(
                    `INSERT INTO Trips (TripDate, Purpose, StartOdometer, EndOdometer, Notes, VehicleId, CreatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [...values, trip.vehicleId!, NowStamp()]
                );
            raised = await RaiseOdometer(txn, trip.vehicleId!, trip.endOdometer);
        });
        return true;
    }, false);

    if (saved && raised) await CheckMileage(trip.vehicleId);
    if (saved) await SyncNotifications();
    return saved;
};

//*** DELETE METHODS ***//

/**
 * Deletes a trip.
 * @param id The trip.
 * @returns True when it was deleted.
 */
export const DeleteTrip = async (id: number): Promise<boolean> => {
    const deleted = await CallDb(async () => {
        await DB().runAsync("DELETE FROM Trips WHERE Id = ?", [id]);
        return true;
    }, false);
    if (deleted) await SyncNotifications();
    return deleted;
};
