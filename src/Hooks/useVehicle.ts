import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { Expense } from "../Models/Expense";
import type { FollowUp, Inspection } from "../Models/Inspection";
import type { FuelLog } from "../Models/FuelLog";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { Reminder } from "../Models/Reminder";
import type { Vehicle } from "../Models/Vehicle";
import type { VehicleDocument } from "../Models/VehicleDocument";
import type { Spec } from "../Models/Spec";
import { MaintenanceCsv } from "../Lib/Csv";
import { ShareCsv } from "../Lib/ShareFile";
import { PrintPage } from "../Lib/Print";
import type { PrintAction } from "../Lib/Print";
import { CostsUntil } from "../Lib/CostRules";
import { MaintenanceReport, VehicleReport } from "../Lib/Reports";
import type { ReportSections } from "../Lib/Reports";
import { STATE_ORDER, ReminderStateOf } from "../Lib/ReminderRules";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { VehicleName } from "../Lib/VehicleRules";
import { GetDocuments } from "../Services/DocumentServices";
import { GetSpecs } from "../Services/SpecServices";
import { GetFuelLogs } from "../Services/FuelServices";
import { GetExpenses } from "../Services/ExpenseServices";
import { GetFollowUps, GetInspection, GetInspections } from "../Services/InspectionServices";
import { GetMaintenance } from "../Services/MaintenanceServices";
import { GetReminders } from "../Services/ReminderServices";
import {
    DeleteVehicle,
    GetVehicle,
    UnarchiveVehicle,
    UpdateOdometer,
    UpdateVehicle,
} from "../Services/VehicleServices";
import { useReminderActions } from "./useReminderActions";

/**
 * The vehicle screen: the vehicle, its maintenance history, reminders and inspections.
 * @param vehicleId The vehicle.
 * @returns Everything on the screen, and its actions.
 */
export const useVehicle = (vehicleId: number | null) => {
    const settings = useSettings();
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [records, setRecords] = useState<MaintenanceRecord[]>([]);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [inspections, setInspections] = useState<Inspection[]>([]);
    const [followUps, setFollowUps] = useState<FollowUp[]>([]);
    const [fuel, setFuel] = useState<FuelLog[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [documents, setDocuments] = useState<VehicleDocument[]>([]);
    const [specs, setSpecs] = useState<Spec[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);
    const [notFound, setNotFound] = useState<boolean>(false);

    /**
     * Reads everything about the vehicle.
     */
    const load = useCallback(async () => {
        if (!vehicleId) {
            setNotFound(true);
            setLoading(false);
            return;
        }
        const [found, history, open, checks, flagged, fills, papers, reference, others] =
            await Promise.all([
                GetVehicle(vehicleId),
                GetMaintenance(vehicleId),
                GetReminders(vehicleId),
                GetInspections(vehicleId),
                GetFollowUps(vehicleId),
                GetFuelLogs(vehicleId),
                GetDocuments(vehicleId),
                GetSpecs(vehicleId),
                GetExpenses(vehicleId),
            ]);
        setVehicle(found);
        setNotFound(!found);
        setRecords(history);
        setReminders(
            [...open].sort(
                (a, b) =>
                    STATE_ORDER[ReminderStateOf(a, settings)] -
                    STATE_ORDER[ReminderStateOf(b, settings)]
            )
        );
        setInspections(checks);
        setFollowUps(flagged);
        setFuel(fills);
        setDocuments(papers);
        setSpecs(reference);
        setExpenses(others);
        setLoading(false);
    }, [vehicleId, settings]);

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
     * Saves changes to the vehicle.
     * @param changed The vehicle.
     * @returns True when it was saved.
     */
    const saveVehicle = async (changed: Vehicle): Promise<boolean> => {
        if (!(await UpdateVehicle(changed))) return false;
        Toast.Success("Vehicle saved.");
        await load();
        return true;
    };

    /**
     * Deletes the vehicle and everything logged for it, then goes back to the garage.
     * @returns True when it was deleted.
     */
    const deleteVehicle = async (): Promise<boolean> => {
        if (!vehicleId || !(await DeleteVehicle(vehicleId))) return false;
        Toast.Success(`${VehicleName(vehicle)} deleted.`);
        if (router.canGoBack()) router.back();
        else router.replace(AsHref(Links.garage));
        return true;
    };

    /**
     * Logs a new odometer reading, which may set off mileage reminders.
     * @param reading The reading.
     * @returns True when it was saved.
     */
    const updateOdometer = async (reading: number): Promise<boolean> => {
        if (!vehicleId || !(await UpdateOdometer(vehicleId, reading))) return false;
        Toast.Success("Odometer updated.");
        await load();
        return true;
    };

    /**
     * Prints or shares the maintenance history.
     * @param action Print, or share a PDF.
     * @param includePhotos Include the receipts.
     */
    const printHistory = async (action: PrintAction, includePhotos: boolean) => {
        if (!vehicle) return;
        const withReceipts = await GetMaintenance(vehicle.id!, includePhotos);
        const html = await MaintenanceReport(
            vehicle,
            withReceipts,
            settings.distanceUnit,
            includePhotos
        );
        await PrintPage(html, `${VehicleName(vehicle)} maintenance`, action);
    };

    /**
     * Prints or shares a report on the whole vehicle.
     * @param action Print, or share a PDF.
     * @param sections What goes in it.
     */
    const printReport = async (action: PrintAction, sections: ReportSections) => {
        if (!vehicle) return;
        const latest = sections.inspection ? inspections[0] : undefined;
        const html = await VehicleReport(
            vehicle,
            {
                specs,
                records: sections.photos ? await GetMaintenance(vehicle.id!, true) : records,
                inspection: latest ? await GetInspection(latest.id!) : null,
                fuel,
                expenses,
                until: CostsUntil(vehicle),
            },
            settings.distanceUnit,
            sections
        );
        await PrintPage(html, `${VehicleName(vehicle)} report`, action);
    };

    /**
     * Shares the maintenance history as a spreadsheet file.
     */
    const exportHistory = () =>
        ShareCsv(
            MaintenanceCsv(records, settings.distanceUnit),
            `${VehicleName(vehicle)} maintenance`
        );

    /**
     * Puts an archived vehicle back in the garage.
     */
    const unarchive = async () => {
        if (!vehicleId || !(await UnarchiveVehicle(vehicleId))) return;
        Toast.Success("Back in the garage.");
        await load();
    };

    const actions = useReminderActions(load);

    return {
        vehicle,
        records,
        reminders,
        inspections,
        followUps,
        fuel,
        expenses,
        documents,
        specs,
        loading,
        refreshing,
        notFound,
        settings,
        load,
        refresh,
        saveVehicle,
        deleteVehicle,
        updateOdometer,
        printHistory,
        printReport,
        exportHistory,
        unarchive,
        ...actions,
    };
};
