import { useCallback, useEffect, useMemo, useState } from "react";
import { useSettings } from "../Context/SettingsContext";
import type { FollowUp } from "../Models/Inspection";
import type { Reminder } from "../Models/Reminder";
import type { Vehicle } from "../Models/Vehicle";
import type { VehicleDocument } from "../Models/VehicleDocument";
import { NeedsRenewal } from "../Lib/DocumentRules";
import { ReminderStateOf } from "../Lib/ReminderRules";
import type { ReminderState } from "../Lib/ReminderRules";
import { GetDocuments } from "../Services/DocumentServices";
import { GetFollowUps } from "../Services/InspectionServices";
import { GetReminders } from "../Services/ReminderServices";
import { GetVehicles } from "../Services/VehicleServices";
import { useReminderActions } from "./useReminderActions";

/**
 * The reminders tab: every open reminder across the garage grouped by urgency, and every
 * inspection follow-up and document that needs renewing.
 * @returns The groups, loading state, and actions.
 */
export const useReminders = () => {
    const settings = useSettings();
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [followUps, setFollowUps] = useState<FollowUp[]>([]);
    const [documents, setDocuments] = useState<VehicleDocument[]>([]);
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);

    /**
     * Reads every reminder and follow-up.
     */
    const load = useCallback(async () => {
        const [open, flagged, list, papers] = await Promise.all([
            GetReminders(),
            GetFollowUps(),
            GetVehicles(),
            GetDocuments(),
        ]);
        setReminders(open);
        setFollowUps(flagged);
        setVehicles(list);
        setDocuments(papers);
        setLoading(false);
    }, []);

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

    const groups = useMemo(() => {
        const byState: Record<ReminderState, Reminder[]> = {
            Overdue: [],
            DueSoon: [],
            Upcoming: [],
            Done: [],
        };
        reminders.forEach((reminder) =>
            byState[ReminderStateOf(reminder, settings)].push(reminder)
        );
        return byState;
    }, [reminders, settings]);

    const actions = useReminderActions(load);

    return {
        groups,
        followUps,
        documents: documents.filter((document) => NeedsRenewal(document, settings)),
        vehicles,
        loading,
        refreshing,
        settings,
        load,
        refresh,
        ...actions,
    };
};
