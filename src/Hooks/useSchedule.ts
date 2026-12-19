import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Vehicle } from "../Models/Vehicle";
import { Rejected } from "../Lib/CallDb";
import { NumberInput, ParseWholeNumber } from "../Lib/Format";
import { PresetDistance, REMINDER_PRESETS, ScheduleReminders } from "../Lib/ReminderRules";
import type { ScheduledService } from "../Lib/ReminderRules";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { AddReminders, GetReminders } from "../Services/ReminderServices";
import { GetVehicle } from "../Services/VehicleServices";

/** A service on the list, its intervals as typed. */
export type ServiceDraft = {
    title: string;
    on: boolean;
    months: string;
    distance: string;
};

/**
 * The service schedule screen: common services to turn into repeating reminders. Services the
 * vehicle already has a reminder for are left out.
 * @param vehicleId The vehicle.
 * @returns The list, loading state, and actions.
 */
export const useSchedule = (vehicleId: number | null) => {
    const { distanceUnit: unit } = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [services, setServices] = useState<ServiceDraft[]>([]);
    const [odometer, setOdometer] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);

    /**
     * Reads the vehicle and works out which services it still needs.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, reminders] = await Promise.all([
                GetVehicle(vehicleId),
                GetReminders(vehicleId),
            ]);
            const taken = new Set(reminders.map((r) => r.title?.toLowerCase()));
            setVehicle(found);
            setOdometer(NumberInput(found?.odometer));
            setServices(
                REMINDER_PRESETS.filter(
                    (preset) => !preset.paperwork && !taken.has(preset.title.toLowerCase())
                ).map((preset) => ({
                    title: preset.title,
                    on: false,
                    months: NumberInput(preset.months),
                    distance: NumberInput(PresetDistance(preset.distance, unit)),
                }))
            );
        }
        setLoading(false);
    }, [vehicleId, unit]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Ticks a service or changes its intervals.
     * @param title The service.
     * @param changes What changes.
     */
    const setService = (title: string, changes: Partial<ServiceDraft>) =>
        setServices((current) =>
            current.map((service) =>
                service.title === title ? { ...service, ...changes } : service
            )
        );

    const chosen = services.filter((service) => service.on);

    /**
     * Adds a reminder for each ticked service and goes back.
     */
    const save = async () => {
        if (!vehicleId) return;
        const picks: ScheduledService[] = chosen.map((service) => ({
            title: service.title,
            months: ParseWholeNumber(service.months),
            distance: ParseWholeNumber(service.distance),
        }));
        const reading = ParseWholeNumber(odometer);
        const plan = ScheduleReminders(vehicleId, reading, picks);
        if (typeof plan === "string") {
            Rejected(plan);
            return;
        }
        setSaving(true);
        const saved = await AddReminders(vehicleId, plan, reading);
        setSaving(false);
        if (!saved) return;
        Toast.Success(`${plan.length} reminder${plan.length === 1 ? "" : "s"} added.`);
        if (router.canGoBack()) router.back();
        else router.replace(AsHref(Links.vehicle(vehicleId)));
    };

    return {
        vehicle,
        services,
        chosenCount: chosen.length,
        odometer,
        loading,
        saving,
        notFound: !loading && !vehicle,
        unit,
        setOdometer,
        setService,
        save,
    };
};
