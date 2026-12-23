import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Expense } from "../Models/Expense";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { Vehicle } from "../Models/Vehicle";
import type { Reading } from "../Lib/MileageRules";
import { Toast } from "../Lib/Toast";
import { DeleteExpense, GetExpenses, SaveExpense } from "../Services/ExpenseServices";
import { GetMaintenance } from "../Services/MaintenanceServices";
import { GetReadings, GetVehicle } from "../Services/VehicleServices";

/**
 * A vehicle's maintenance and other expenses, for the costs screen.
 * @param vehicleId The vehicle.
 * @returns The lists, its odometer readings, and actions for expenses.
 */
export const useVehicleCosts = (vehicleId: number | null) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [records, setRecords] = useState<MaintenanceRecord[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [readings, setReadings] = useState<Reading[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    /**
     * Reads the vehicle, its maintenance and its expenses.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, history, others, dated] = await Promise.all([
                GetVehicle(vehicleId),
                GetMaintenance(vehicleId),
                GetExpenses(vehicleId),
                GetReadings(vehicleId),
            ]);
            setVehicle(found);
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
        records,
        expenses,
        readings,
        loading,
        notFound: !loading && !vehicle,
        unit: settings.distanceUnit,
        saveExpense,
        deleteExpense,
    };
};
