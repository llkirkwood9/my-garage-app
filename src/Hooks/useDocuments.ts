import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Vehicle } from "../Models/Vehicle";
import type { VehicleDocument } from "../Models/VehicleDocument";
import { GetDocuments } from "../Services/DocumentServices";
import { GetVehicle } from "../Services/VehicleServices";

/**
 * A vehicle's list of documents.
 * @param vehicleId The vehicle.
 * @returns The documents and loading state.
 */
export const useDocuments = (vehicleId: number | null) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [documents, setDocuments] = useState<VehicleDocument[]>([]);
    const [loading, setLoading] = useState<boolean>(true);

    /**
     * Reads the vehicle and its documents.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, list] = await Promise.all([
                GetVehicle(vehicleId),
                GetDocuments(vehicleId),
            ]);
            setVehicle(found);
            setDocuments(list);
        }
        setLoading(false);
    }, [vehicleId]);

    useEffect(() => {
        load();
    }, [load]);

    return { vehicle, documents, loading, notFound: !loading && !vehicle, settings, load };
};
