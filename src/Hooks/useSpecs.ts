import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import type { Spec } from "../Models/Spec";
import type { Vehicle } from "../Models/Vehicle";
import { Rejected } from "../Lib/CallDb";
import { AsHref, Links } from "../Lib/Screens";
import { COMMON_SPECS, FilledSpecs, WithCommonSpecs } from "../Lib/SpecRules";
import { Toast } from "../Lib/Toast";
import { GetSpecs, SaveSpecs } from "../Services/SpecServices";
import { GetVehicle } from "../Services/VehicleServices";
import { useUnsavedChanges } from "./UseUnsavedChanges";

/**
 * The specs screen: the common specs ready to fill in, and the user's own.
 * @param vehicleId The vehicle.
 * @returns The list, loading state, and actions.
 */
export const useSpecs = (vehicleId: number | null) => {
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [specs, setSpecs] = useState<Spec[]>([]);
    const [initial, setInitial] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const unsavedChanges = useUnsavedChanges(initial !== null && JSON.stringify(specs) !== initial);

    /**
     * Reads the vehicle and its specs.
     */
    const load = useCallback(async () => {
        if (vehicleId) {
            const [found, saved] = await Promise.all([GetVehicle(vehicleId), GetSpecs(vehicleId)]);
            const start = WithCommonSpecs(saved);
            setVehicle(found);
            setSpecs(start);
            setInitial(JSON.stringify(start));
        }
        setLoading(false);
    }, [vehicleId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Changes a spec's value.
     * @param name The spec.
     * @param value What was typed.
     */
    const setValue = (name: string, value: string) =>
        setSpecs((current) =>
            current.map((spec) => (spec.name === name ? { ...spec, value } : spec))
        );

    /**
     * Adds a spec of the user's own to the end.
     * @param typed Its name.
     * @returns True when it was added.
     */
    const addSpec = (typed: string): boolean => {
        const name = typed.trim();
        if (!name) return false;
        if (
            Rejected(
                specs.some((spec) => spec.name.toLowerCase() === name.toLowerCase())
                    ? "That's already on the list."
                    : null
            )
        )
            return false;
        setSpecs((current) => [...current, { name, value: "" }]);
        return true;
    };

    /**
     * Takes one of the user's own specs off the list.
     * @param name The spec.
     */
    const removeSpec = (name: string) =>
        setSpecs((current) => current.filter((spec) => spec.name !== name));

    /**
     * Saves the list and goes back.
     */
    const save = async () => {
        if (!vehicleId) return;
        setSaving(true);
        const saved = await SaveSpecs(vehicleId, FilledSpecs(specs));
        setSaving(false);
        if (!saved) return;
        unsavedChanges.allowLeaving();
        Toast.Success("Specs saved.");
        if (router.canGoBack()) router.back();
        else router.replace(AsHref(Links.vehicle(vehicleId)));
    };

    return {
        vehicle,
        common: specs.filter((spec) => COMMON_SPECS.includes(spec.name)),
        custom: specs.filter((spec) => !COMMON_SPECS.includes(spec.name)),
        loading,
        saving,
        notFound: !loading && !vehicle,
        unsavedChanges,
        setValue,
        addSpec,
        removeSpec,
        save,
    };
};
