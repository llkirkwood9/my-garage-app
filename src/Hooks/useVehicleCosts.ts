import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Expense } from "../Models/Expense";
import type { FuelLog } from "../Models/FuelLog";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { Vehicle } from "../Models/Vehicle";
import type { Reading } from "../Lib/MileageRules";
import { Toast } from "../Lib/Toast";
import { DeleteExpense, GetExpenses, SaveExpense } from "../Services/ExpenseServices";
import { DeleteFuelLog, GetFuelLogs, SaveFuelLog } from "../Services/FuelServices";
import { GetMaintenance } from "../Services/MaintenanceServices";
import { GetReadings, GetVehicle } from "../Services/VehicleServices";

/**
 * A vehicle's fill-ups, maintenance and other expenses, for the fuel and costs screens.
 * @param vehicleId The vehicle.
 * @returns The lists, its odometer readings, and actions for fill-ups and expenses.
 */
export const useVehicleCosts = (vehicleId: number | null) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [fuel, setFuel] = useState<FuelLog[]>([]);
    const [records, setRecords] = useState<MaintenanceRecord[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [readings, setReadings] = useState<Reading[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    /**
     * Reads the vehicle, its fill-ups, its maintenance and its expenses.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, fills, history, others, dated] = await Promise.all([
                GetVehicle(vehicleId),
                GetFuelLogs(vehicleId),
                GetMaintenance(vehicleId),
                GetExpenses(vehicleId),
                GetReadings(vehicleId),
            ]);
            setVehicle(found);
            setFuel(fills);
            setRecords(history);
            setExpenses(others);
            setReadings(dated);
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

    /**
     * Saves an expense.
     * @param expense The expense.
     * @returns True when it was saved.
     */
    const saveExpense = async (expense: Expense): Promise<boolean> => {
        if (!vehicleId || !(await SaveExpense({ ...expense, vehicleId }))) return false;
        Toast.Success(expense.id ? "Expense saved." : "Expense logged.");
        await load();
        return true;
    };

    /**
     * Deletes an expense.
     * @param expense The expense.
     * @returns True when it was deleted.
     */
    const deleteExpense = async (expense: Expense): Promise<boolean> => {
        if (!expense.id || !(await DeleteExpense(expense.id))) return false;
        Toast.Success("Expense deleted.");
        await load();
        return true;
    };

    return {
        vehicle,
        fuel,
        records,
        expenses,
        readings,
        loading,
        notFound: !loading && !vehicle,
        unit: settings.distanceUnit,
        saveFuel,
        deleteFuel,
        saveExpense,
        deleteExpense,
    };
};
