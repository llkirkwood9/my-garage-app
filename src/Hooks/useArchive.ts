import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Vehicle } from "../Models/Vehicle";
import { CurrencyInput, NumberInput, ParseCurrency, ParseWholeNumber, Today } from "../Lib/Format";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { VehicleName } from "../Lib/VehicleRules";
import { ArchiveVehicle, GetVehicle } from "../Services/VehicleServices";

/** The archive form as typed. */
export type ArchiveForm = {
    sold: boolean;
    saleDate: string;
    salePrice: string;
    odometer: string;
};

/**
 * The archive screen: puts a vehicle away, with its sale details, or changes them later.
 * @param vehicleId The vehicle.
 * @returns The form, loading state, and actions.
 */
export const useArchive = (vehicleId: number | null) => {
    const { distanceUnit: unit } = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [form, setForm] = useState<ArchiveForm>({
        sold: true,
        saleDate: Today(),
        salePrice: "",
        odometer: "",
    });
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);

    /**
     * Reads the vehicle.
     */
    const load = useCallback(async () => {
        const found = vehicleId ? await GetVehicle(vehicleId) : null;
        setVehicle(found);
        if (found)
            setForm({
                sold: !found.archivedAt || Boolean(found.saleDate),
                saleDate: found.saleDate ?? Today(),
                salePrice: CurrencyInput(found.salePriceCents),
                odometer: NumberInput(found.odometer),
            });
        setLoading(false);
    }, [vehicleId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Changes one field.
     * @param field The field.
     * @param value Its new value.
     */
    const setField = <K extends keyof ArchiveForm>(field: K, value: ArchiveForm[K]) =>
        setForm((current) => ({ ...current, [field]: value }));

    /**
     * Archives the vehicle and goes to the garage, or saves its details and goes back.
     */
    const save = async () => {
        if (!vehicle) return;
        setSaving(true);
        const saved = await ArchiveVehicle(
            vehicle,
            form.sold
                ? {
                      saleDate: form.saleDate,
                      salePriceCents: ParseCurrency(form.salePrice),
                      odometer: ParseWholeNumber(form.odometer),
                  }
                : null
        );
        setSaving(false);
        if (!saved) return;
        if (vehicle.archivedAt && router.canGoBack()) {
            Toast.Success("Details saved.");
            router.back();
            return;
        }
        Toast.Success(`${VehicleName(vehicle)} archived.`);
        router.dismissTo(AsHref(Links.garage));
    };

    return {
        vehicle,
        form,
        loading,
        saving,
        notFound: !loading && !vehicle,
        unit,
        setField,
        save,
    };
};
