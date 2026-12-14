import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import OdometerModal from "../Components/Garage/OdometerModal";
import VehicleFormModal from "../Components/Garage/VehicleFormModal";
import InspectionRow from "../Components/Inspections/InspectionRow";
import MaintenanceRow from "../Components/Maintenance/MaintenanceRow";
import PrintModal from "../Components/Print/PrintModal";
import CompleteReminderModal from "../Components/Reminders/CompleteReminderModal";
import FollowUpRow from "../Components/Reminders/FollowUpRow";
import ReminderFormModal from "../Components/Reminders/ReminderFormModal";
import ReminderRow from "../Components/Reminders/ReminderRow";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import Icon from "../Components/Elements/Icon";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import Text from "../Components/Elements/Text";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import { useVehicle } from "../Hooks/useVehicle";
import type { Reminder } from "../Models/Reminder";
import { FormatCurrency, FormatDistance } from "../Lib/Format";
import { TotalCost } from "../Lib/MaintenanceRules";
import { AsHref, Links, NEW_ID, Screens } from "../Lib/Screens";
import { VehicleDescription, VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Section = "maintenance" | "reminders" | "inspections";

type Props = {
    vehicleId: number | null;
};

/**
 * One vehicle: its details and odometer, then its maintenance history, reminders and inspections.
 */
const VehiclePage = ({ vehicleId }: Props) => {
    const {
        vehicle,
        records,
        reminders,
        inspections,
        followUps,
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
        saveReminder,
        completeReminder,
        deleteReminder,
        resolveFollowUp,
    } = useVehicle(vehicleId);
    useRefreshOnFocus(load);

    const [section, setSection] = useState<Section>("maintenance");
    const [editing, setEditing] = useState<boolean>(false);
    const [logging, setLogging] = useState<boolean>(false);
    const [printing, setPrinting] = useState<boolean>(false);
    const [reminderForm, setReminderForm] = useState<Reminder | "new" | null>(null);
    const [completing, setCompleting] = useState<Reminder | null>(null);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const unit = settings.distanceUnit;
    const name = VehicleName(vehicle);
    const description = vehicle ? VehicleDescription(vehicle) : "";
    const attention = reminders.length + followUps.length;

    return (
        <Page onRefresh={refresh} refreshing={refreshing} edges={["left", "right"]}>
            <Stack.Screen options={{ title: name || Screens.vehicle.title }} />

            {loading || !vehicle ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
                    <Card className="gap-3">
                        <View className="flex-row items-center gap-4">
                            <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-700">
                                {vehicle.photoUri ? (
                                    <Image
                                        source={{ uri: vehicle.photoUri }}
                                        style={{ width: 96, height: 96 }}
                                        contentFit="cover"
                                    />
                                ) : (
                                    <Icon
                                        icon="fa-solid fa-car-side"
                                        className="text-4xl text-zinc-400"
                                    />
                                )}
                            </View>
                            <View className="flex-1 gap-0.5">
                                <Text className="text-xl font-bold">{name}</Text>
                                {description !== name && description !== "" && (
                                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                                        {description}
                                    </Text>
                                )}
                                {vehicle.licensePlate ? (
                                    <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                                        Plate {vehicle.licensePlate}
                                    </Text>
                                ) : null}
                                {vehicle.vin ? (
                                    <Text
                                        className="text-xs text-zinc-500 dark:text-zinc-400"
                                        selectable
                                    >
                                        VIN {vehicle.vin}
                                    </Text>
                                ) : null}
                            </View>
                        </View>
                        <View className="flex-row items-center gap-2">
                            <View className="flex-1">
                                <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                                    Odometer
                                </Text>
                                <Text className="text-lg font-semibold tabular-nums">
                                    {FormatDistance(vehicle.odometer, unit) || "Not logged"}
                                </Text>
                            </View>
                            <Button
                                text="Update"
                                icon="fa-solid fa-gauge-high"
                                onClick={() => setLogging(true)}
                                className="bg-zinc-600 dark:bg-zinc-600"
                            />
                            <Button
                                text="Edit"
                                icon="fa-solid fa-pen"
                                onClick={() => setEditing(true)}
                                className="bg-zinc-600 dark:bg-zinc-600"
                            />
                        </View>
                    </Card>

                    <SegmentedControl
                        label="Vehicle sections"
                        value={section}
                        onChange={setSection}
                        options={[
                            { value: "maintenance", label: `Maintenance` },
                            {
                                value: "reminders",
                                label: attention ? `Reminders (${attention})` : "Reminders",
                            },
                            { value: "inspections", label: "Inspections" },
                        ]}
                    />

                    {section === "maintenance" && (
                        <View className="gap-3">
                            <SectionHeader
                                title="History"
                                detail={
                                    records.length
                                        ? `${FormatCurrency(TotalCost(records))} total`
                                        : undefined
                                }
                                actions={
                                    <View className="flex-row gap-2">
                                        {records.length > 0 && (
                                            <Button
                                                icon="fa-solid fa-print"
                                                title="Print maintenance history"
                                                onClick={() => setPrinting(true)}
                                                className="bg-zinc-600 dark:bg-zinc-600"
                                            />
                                        )}
                                        <Button
                                            text="Log"
                                            icon="fa-solid fa-plus"
                                            onClick={() =>
                                                router.push(
                                                    AsHref(Links.maintenance(vehicle.id!, NEW_ID))
                                                )
                                            }
                                        />
                                    </View>
                                }
                            />
                            {records.length === 0 ? (
                                <EmptyState
                                    icon="fa-solid fa-screwdriver-wrench"
                                    message="No maintenance logged yet. Log a service with its receipt to start the history."
                                />
                            ) : (
                                records.map((record) => (
                                    <MaintenanceRow
                                        key={record.id}
                                        record={record}
                                        unit={unit}
                                        onPress={() =>
                                            router.push(
                                                AsHref(Links.maintenance(vehicle.id!, record.id!))
                                            )
                                        }
                                    />
                                ))
                            )}
                        </View>
                    )}

                    {section === "reminders" && (
                        <View className="gap-3">
                            <SectionHeader
                                title="Reminders"
                                actions={
                                    <Button
                                        text="Add"
                                        icon="fa-solid fa-plus"
                                        onClick={() => setReminderForm("new")}
                                    />
                                }
                            />
                            {reminders.length === 0 ? (
                                <EmptyState
                                    icon="fa-solid fa-bell"
                                    message="No reminders. Add one for the next oil change, tire rotation or registration."
                                />
                            ) : (
                                reminders.map((reminder) => (
                                    <ReminderRow
                                        key={reminder.id}
                                        reminder={reminder}
                                        settings={settings}
                                        onPress={() => setReminderForm(reminder)}
                                        onDone={() => setCompleting(reminder)}
                                    />
                                ))
                            )}
                            {followUps.length > 0 && (
                                <>
                                    <SectionHeader
                                        title="Inspection follow-ups"
                                        detail={String(followUps.length)}
                                    />
                                    {followUps.map((followUp) => (
                                        <FollowUpRow
                                            key={followUp.itemId}
                                            followUp={followUp}
                                            onPress={() =>
                                                router.push(
                                                    AsHref(
                                                        Links.inspection(
                                                            vehicle.id!,
                                                            followUp.inspectionId!
                                                        )
                                                    )
                                                )
                                            }
                                            onResolve={() => resolveFollowUp(followUp.itemId!)}
                                        />
                                    ))}
                                </>
                            )}
                        </View>
                    )}

                    {section === "inspections" && (
                        <View className="gap-3">
                            <SectionHeader
                                title="Inspections"
                                actions={
                                    <Button
                                        text="New"
                                        icon="fa-solid fa-clipboard-check"
                                        onClick={() =>
                                            router.push(
                                                AsHref(Links.inspection(vehicle.id!, NEW_ID))
                                            )
                                        }
                                    />
                                }
                            />
                            {inspections.length === 0 ? (
                                <EmptyState
                                    icon="fa-solid fa-clipboard-list"
                                    message="No inspections yet. Walk round the vehicle and mark each item green, yellow or red."
                                />
                            ) : (
                                inspections.map((inspection) => (
                                    <InspectionRow
                                        key={inspection.id}
                                        inspection={inspection}
                                        unit={unit}
                                        onPress={() =>
                                            router.push(
                                                AsHref(
                                                    Links.inspection(vehicle.id!, inspection.id!)
                                                )
                                            )
                                        }
                                    />
                                ))
                            )}
                        </View>
                    )}
                </>
            )}

            {editing && vehicle && (
                <VehicleFormModal
                    vehicle={vehicle}
                    onSave={saveVehicle}
                    onDelete={deleteVehicle}
                    onClose={() => setEditing(false)}
                />
            )}
            {logging && vehicle && (
                <OdometerModal
                    current={vehicle.odometer}
                    unit={unit}
                    onSave={updateOdometer}
                    onClose={() => setLogging(false)}
                />
            )}
            {printing && (
                <PrintModal
                    title="Maintenance history"
                    onPrint={printHistory}
                    onClose={() => setPrinting(false)}
                />
            )}
            {reminderForm && vehicle && (
                <ReminderFormModal
                    reminder={reminderForm === "new" ? null : reminderForm}
                    vehicles={[vehicle]}
                    unit={unit}
                    onSave={saveReminder}
                    onDelete={deleteReminder}
                    onClose={() => setReminderForm(null)}
                />
            )}
            {completing && (
                <CompleteReminderModal
                    reminder={completing}
                    unit={unit}
                    onComplete={completeReminder}
                    onClose={() => setCompleting(null)}
                />
            )}
        </Page>
    );
};

export default VehiclePage;
