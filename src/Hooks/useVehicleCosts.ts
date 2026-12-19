import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { FuelLog } from "../Models/FuelLog";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { Vehicle } from "../Models/Vehicle";
import { Toast } from "../Lib/Toast";
import { DeleteFuelLog, GetFuelLogs, SaveFuelLog } from "../Services/FuelServices";
import { GetMaintenance } from "../Services/MaintenanceServices";
import { GetVehicle } from "../Services/VehicleServices";

/**
 * A vehicle's fill-ups and maintenance, for the fuel and costs screens.
 * @param vehicleId The vehicle.
 * @returns Both lists, and the fuel log's actions.
 */
export const useVehicleCosts = (vehicleId: number | null) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [fuel, setFuel] = useState<FuelLog[]>([]);
    const [records, setRecords] = useState<MaintenanceRecord[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    /**
     * Reads the vehicle, its fill-ups and its maintenance.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, fills, history] = await Promise.all([
                GetVehicle(vehicleId),
                GetFuelLogs(vehicleId),
                GetMaintenance(vehicleId),
            ]);
            setVehicle(found);
            setFuel(fills);
            setRecords(history);
        }
        setLoading(false);
    }, [vehicleId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Saves a fill-up.
     * @param log The fill-up.
     * @returns True when it was saved.
     */
    const saveFuel = async (log: FuelLog): Promise<boolean> => {
        if (!vehicleId || !(await SaveFuelLog({ ...log, vehicleId }))) return false;
        Toast.Success(log.id ? "Fill-up saved." : "Fuel logged.");
        await load();
        return true;
    };

    /**
     * Deletes a fill-up.
     * @param log The fill-up.
     * @returns True when it was deleted.
     */
    const deleteFuel = async (log: FuelLog): Promise<boolean> => {
        if (!log.id || !(await DeleteFuelLog(log.id))) return false;
        Toast.Success("Fill-up deleted.");
        await load();
        return true;
    };

    return {
        vehicle,
        fuel,
        records,
        loading,
        notFound: !loading && !vehicle,
        unit: settings.distanceUnit,
        saveFuel,
        deleteFuel,
    };
};
