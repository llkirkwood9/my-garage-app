import type { Spec } from "../Models/Spec";
import { CallDb } from "../Lib/CallDb";
import { DB, RunInTransaction } from "../Lib/Database";

//*** GET METHODS ***//

/**
 * A vehicle's specs, in the order they were listed.
 * @param vehicleId The vehicle.
 * @returns The specs; empty on failure.
 */
export const GetSpecs = async (vehicleId: number): Promise<Spec[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<{ Name: string; Value: string }>(
                "SELECT Name, Value FROM Specs WHERE VehicleId = ? ORDER BY SortOrder, Id",
                [vehicleId]
            );
            return rows.map((row) => ({ name: row.Name, value: row.Value }));
        },
        [],
        "The specs couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Replaces a vehicle's specs.
 * @param vehicleId The vehicle.
 * @param specs The whole list.
 * @returns True when it was saved.
 */
export const SaveSpecs = async (vehicleId: number, specs: Spec[]): Promise<boolean> =>
    CallDb(async () => {
        await RunInTransaction(DB(), async (txn) => {
            await txn.runAsync("DELETE FROM Specs WHERE VehicleId = ?", [vehicleId]);
            for (const [index, spec] of specs.entries())
                await txn.runAsync(
                    "INSERT INTO Specs (VehicleId, Name, Value, SortOrder) VALUES (?, ?, ?, ?)",
                    [vehicleId, spec.name.trim(), spec.value.trim(), index]
                );
        });
        return true;
    }, false);
