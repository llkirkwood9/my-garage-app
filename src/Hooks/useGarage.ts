import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Vehicle, VehicleSummary } from "../Models/Vehicle";
import { SummarizeVehicles } from "../Lib/ReminderRules";
import { Toast } from "../Lib/Toast";
import { GetDocuments } from "../Services/DocumentServices";
import { GetFollowUps } from "../Services/InspectionServices";
import { GetReminders } from "../Services/ReminderServices";
import { AddVehicle, GetVehicles } from "../Services/VehicleServices";

/**
 * The garage screen: every vehicle with what needs attention, and the archived ones.
 * @returns The vehicles, loading state, and actions.
 */
export const useGarage = () => {
    const settings = useSettings();
    const [vehicles, setVehicles] = useState<VehicleSummary[]>([]);
    const [archived, setArchived] = useState<VehicleSummary[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);

    /**
     * Reads the vehicles and their reminders.
     */
    const load = useCallback(async () => {
        const [list, reminders, followUps, documents, put] = await Promise.all([
            GetVehicles(),
            GetReminders(),
            GetFollowUps(),
            GetDocuments(),
            GetVehicles(true),
        ]);
        // A document that expires counts like a reminder due that day.
        const expiries = documents
            .filter((document) => document.expiryDate)
            .map(({ vehicleId, expiryDate }) => ({ vehicleId, dueDate: expiryDate }));
        setVehicles(SummarizeVehicles(list, [...reminders, ...expiries], followUps, settings));
        setArchived(put);
        setLoading(false);
    }, [settings]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Pull to refresh.
     */
    const refresh = async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
    };

    /**
     * Adds a vehicle.
     * @param vehicle The new vehicle.
     * @returns The saved vehicle, or null when it wasn't saved.
     */
    const addVehicle = async (vehicle: Vehicle): Promise<Vehicle | null> => {
        const saved = await AddVehicle(vehicle);
        if (!saved) return null;
        Toast.Success("Vehicle added.");
        await load();
        return saved;
    };

    return { vehicles, archived, loading, refreshing, load, refresh, addVehicle, settings };
};
