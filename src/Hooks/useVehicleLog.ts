import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Vehicle } from "../Models/Vehicle";
import type { Reading } from "../Lib/MileageRules";
import { Toast } from "../Lib/Toast";
import { GetReadings, GetVehicle } from "../Services/VehicleServices";

/** How a log's entries are read, saved and deleted. */
type LogServices<T> = {
    get: (vehicleId: number) => Promise<T[]>;
    save: (entry: T) => Promise<boolean>;
    remove: (id: number) => Promise<boolean>;
    /** What an entry is called in messages: "Trip". */
    noun: string;
};

/**
 * A vehicle's log of one kind of thing, such as trips or tire checks.
 * @param vehicleId The vehicle.
 * @param services Its entries' services; must be the same object on every render.
 * @returns The vehicle, the entries, its odometer readings, and actions.
 */
export const useVehicleLog = <T extends { id?: number; vehicleId?: number }>(
    vehicleId: number | null,
    services: LogServices<T>
) => {
    const { distanceUnit: unit } = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [entries, setEntries] = useState<T[]>([]);
    const [readings, setReadings] = useState<Reading[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    /**
     * Reads the vehicle and the log.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, list, dated] = await Promise.all([
                GetVehicle(vehicleId),
                services.get(vehicleId),
                GetReadings(vehicleId),
            ]);
            setVehicle(found);
            setEntries(list);
            setReadings(dated);
        }
        setLoading(false);
    }, [vehicleId, services]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Saves an entry.
     * @param entry The entry.
     * @returns True when it was saved.
     */
    const saveEntry = async (entry: T): Promise<boolean> => {
        if (!vehicleId || !(await services.save({ ...entry, vehicleId }))) return false;
        Toast.Success(`${services.noun} saved.`);
        await load();
        return true;
    };

    /**
     * Deletes an entry.
     * @param entry The entry.
     * @returns True when it was deleted.
     */
    const deleteEntry = async (entry: T): Promise<boolean> => {
        if (!entry.id || !(await services.remove(entry.id))) return false;
        Toast.Success(`${services.noun} deleted.`);
        await load();
        return true;
    };

    return {
        vehicle,
        entries,
        readings,
        loading,
        notFound: !loading && !vehicle,
        unit,
        saveEntry,
        deleteEntry,
    };
};
