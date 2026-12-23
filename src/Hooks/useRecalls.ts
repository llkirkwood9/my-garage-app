import { useCallback, useEffect, useState } from "react";
import type { Vehicle } from "../Models/Vehicle";
import { AddDays, Today } from "../Lib/Format";
import { Limits } from "../Lib/Limits";
import { FindRecalls, LookupProblem } from "../Lib/Nhtsa";
import type { Recall } from "../Lib/Nhtsa";
import { Toast } from "../Lib/Toast";
import { GetReminders, SaveReminder } from "../Services/ReminderServices";
import { GetVehicle } from "../Services/VehicleServices";

/** How long a recall's reminder gives to book it in. */
const REMIND_DAYS = 14;

/**
 * The recalls screen: looks up a vehicle's model when asked, and turns recalls into reminders.
 * @param vehicleId The vehicle.
 * @returns The recalls, which have reminders, and actions.
 */
export const useRecalls = (vehicleId: number | null) => {
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    /** Null until it has been checked. */
    const [recalls, setRecalls] = useState<Recall[] | null>(null);
    const [reminded, setReminded] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);
    const [checking, setChecking] = useState<boolean>(false);

    /**
     * Reads the vehicle, and its reminders' notes, which hold the recall numbers they came from.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, reminders] = await Promise.all([
                GetVehicle(vehicleId),
                GetReminders(vehicleId, true),
            ]);
            setVehicle(found);
            setReminded(reminders.map((reminder) => reminder.notes).join("\n"));
        }
        setLoading(false);
    }, [vehicleId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Looks the model up. This goes to the internet.
     */
    const check = async () => {
        if (!vehicle) return;
        setChecking(true);
        try {
            setRecalls(await FindRecalls(vehicle));
        } catch (error) {
            Toast.Error(error instanceof LookupProblem ? error.message : "The check failed.");
        }
        setChecking(false);
    };

    /**
     * Adds a reminder to get a recall fixed.
     * @param recall The recall.
     */
    const remind = async (recall: Recall) => {
        const saved = await SaveReminder({
            vehicleId: vehicleId!,
            title: `Recall: ${recall.component}`.slice(0, Limits.title),
            dueDate: AddDays(Today(), REMIND_DAYS),
            notes: `NHTSA ${recall.campaign}\n${recall.remedy}`.slice(0, Limits.notes),
        });
        if (!saved) return;
        Toast.Success("Reminder added.");
        await load();
    };

    return {
        vehicle,
        recalls,
        hasReminder: (recall: Recall) => reminded.includes(recall.campaign),
        loading,
        checking,
        notFound: !loading && !vehicle,
        canCheck: Boolean(vehicle?.year && vehicle.make?.trim() && vehicle.model?.trim()),
        check,
        remind,
    };
};
