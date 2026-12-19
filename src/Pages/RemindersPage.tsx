import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import DocumentRow from "../Components/Documents/DocumentRow";
import CompleteReminderModal from "../Components/Reminders/CompleteReminderModal";
import FollowUpRow from "../Components/Reminders/FollowUpRow";
import ReminderFormModal from "../Components/Reminders/ReminderFormModal";
import ReminderRow from "../Components/Reminders/ReminderRow";
import Button from "../Components/Elements/Button";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import PageHeader from "../Components/Elements/PageHeader";
import SectionHeader from "../Components/Elements/SectionHeader";
import { useReminders } from "../Hooks/useReminders";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import type { Reminder } from "../Models/Reminder";
import type { ReminderState } from "../Lib/ReminderRules";
import { AsHref, Links, Screens } from "../Lib/Screens";

const SECTIONS: { state: ReminderState; title: string }[] = [
    { state: "Overdue", title: "Due now" },
    { state: "DueSoon", title: "Due soon" },
    { state: "Upcoming", title: "Upcoming" },
];

/**
 * The reminders tab: everything coming due across the garage, most urgent first, and every
 * yellow or red inspection item waiting to be dealt with.
 */
const RemindersPage = () => {
    const {
        groups,
        followUps,
        documents,
        vehicles,
        loading,
        refreshing,
        settings,
        load,
        refresh,
        saveReminder,
        completeReminder,
        deleteReminder,
        resolveFollowUp,
    } = useReminders();
    useRefreshOnFocus(load);
    const [form, setForm] = useState<Reminder | "new" | null>(null);
    const [completing, setCompleting] = useState<Reminder | null>(null);

    const total = groups.Overdue.length + groups.DueSoon.length + groups.Upcoming.length;

    return (
        <Page onRefresh={refresh} refreshing={refreshing}>
            <PageHeader
                title={Screens.reminders.title}
                actions={
                    vehicles.length > 0 ? (
                        <Button text="Add" icon="fa-solid fa-plus" onClick={() => setForm("new")} />
                    ) : undefined
                }
            />

            {loading ? (
                <ListSkeleton rows={4} />
            ) : vehicles.length === 0 ? (
                <EmptyState
                    icon="fa-solid fa-car"
                    message="Add a vehicle first."
                    action={
                        <Button
                            text="Go to garage"
                            onClick={() => router.navigate(AsHref(Links.garage))}
                        />
                    }
                />
            ) : total === 0 && followUps.length === 0 && documents.length === 0 ? (
                <EmptyState
                    icon="fa-solid fa-bell-slash"
                    message="No reminders."
                    action={
                        <Button
                            text="Add reminder"
                            icon="fa-solid fa-plus"
                            onClick={() => setForm("new")}
                        />
                    }
                />
            ) : (
                <>
                    {documents.length > 0 && (
                        <View className="gap-3">
                            <SectionHeader
                                title={Screens.documents.title}
                                detail={String(documents.length)}
                            />
                            {documents.map((document) => (
                                <DocumentRow
                                    key={document.id}
                                    document={document}
                                    settings={settings}
                                    showVehicle={vehicles.length > 1}
                                    onPress={() =>
                                        router.push(
                                            AsHref(
                                                Links.document(document.vehicleId!, document.id!)
                                            )
                                        )
                                    }
                                />
                            ))}
                        </View>
                    )}

                    {SECTIONS.filter((section) => groups[section.state].length > 0).map(
                        (section) => (
                            <View key={section.state} className="gap-3">
                                <SectionHeader
                                    title={section.title}
                                    detail={String(groups[section.state].length)}
                                />
                                {groups[section.state].map((reminder) => (
                                    <ReminderRow
                                        key={reminder.id}
                                        reminder={reminder}
                                        settings={settings}
                                        showVehicle={vehicles.length > 1}
                                        onPress={() => setForm(reminder)}
                                        onDone={() => setCompleting(reminder)}
                                    />
                                ))}
                            </View>
                        )
                    )}

                    {followUps.length > 0 && (
                        <View className="gap-3">
                            <SectionHeader
                                title="Inspection follow-ups"
                                detail={String(followUps.length)}
                            />
                            {followUps.map((followUp) => (
                                <FollowUpRow
                                    key={followUp.itemId}
                                    followUp={followUp}
                                    showVehicle={vehicles.length > 1}
                                    onPress={() =>
                                        router.push(
                                            AsHref(
                                                Links.inspection(
                                                    followUp.vehicleId!,
                                                    followUp.inspectionId!
                                                )
                                            )
                                        )
                                    }
                                    onLogRepair={() =>
                                        router.push(
                                            AsHref(
                                                Links.logRepair(
                                                    followUp.vehicleId!,
                                                    followUp.itemId!
                                                )
                                            )
                                        )
                                    }
                                    onResolve={() => resolveFollowUp(followUp.itemId!)}
                                />
                            ))}
                        </View>
                    )}
                </>
            )}

            {form && (
                <ReminderFormModal
                    reminder={form === "new" ? null : form}
                    vehicles={vehicles}
                    unit={settings.distanceUnit}
                    onSave={saveReminder}
                    onDelete={deleteReminder}
                    onClose={() => setForm(null)}
                />
            )}
            {completing && (
                <CompleteReminderModal
                    reminder={completing}
                    unit={settings.distanceUnit}
                    onComplete={completeReminder}
                    onClose={() => setCompleting(null)}
                />
            )}
        </Page>
    );
};

export default RemindersPage;
