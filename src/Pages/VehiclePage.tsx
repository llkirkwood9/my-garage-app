import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import OdometerModal from "../Components/Garage/OdometerModal";
import VehicleFormModal from "../Components/Garage/VehicleFormModal";
import InspectionRow from "../Components/Inspections/InspectionRow";
import MaintenanceRow from "../Components/Maintenance/MaintenanceRow";
import PrintModal from "../Components/Print/PrintModal";
import ReportModal from "../Components/Print/ReportModal";
import CompleteReminderModal from "../Components/Reminders/CompleteReminderModal";
import FollowUpRow from "../Components/Reminders/FollowUpRow";
import ReminderFormModal from "../Components/Reminders/ReminderFormModal";
import ReminderRow from "../Components/Reminders/ReminderRow";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import Icon from "../Components/Elements/Icon";
import LinkTile from "../Components/Elements/LinkTile";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import StatCard from "../Components/Elements/StatCard";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import { useVehicle } from "../Hooks/useVehicle";
import type { Reminder } from "../Models/Reminder";
import { FormatCurrency, FormatDistance } from "../Lib/Format";
import { AllCosts, CostsUntil } from "../Lib/CostRules";
import { HasExpired } from "../Lib/DocumentRules";
import { AverageEconomy, FormatEconomy } from "../Lib/FuelRules";
import { SearchMaintenance, TotalCost } from "../Lib/MaintenanceRules";
import { AsHref, Links, NEW_ID, Screens } from "../Lib/Screens";
import { ArchiveText, VehicleDescription, VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

/** The search box appears once the history is longer than a screen. */
const SEARCH_FROM = 5;

type Section = "maintenance" | "reminders" | "inspections";

type Props = {
    vehicleId: number | null;
    /** Opens the sheet that marks this reminder done. */
    doneReminderId?: number | null;
    /** Opens the sheet that updates the odometer. */
    askOdometer?: boolean;
};

/**
 * One vehicle: its details and odometer, then its maintenance history, reminders and inspections.
 */
const VehiclePage = ({ vehicleId, doneReminderId = null, askOdometer = false }: Props) => {
    const {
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
        saveReminder,
        completeReminder,
        deleteReminder,
        resolveFollowUp,
    } = useVehicle(vehicleId);
    useRefreshOnFocus(load);

    const [section, setSection] = useState<Section>("maintenance");
    const [search, setSearch] = useState<string>("");
    const [editing, setEditing] = useState<boolean>(false);
    const [logging, setLogging] = useState<boolean>(askOdometer);
    const [printing, setPrinting] = useState<boolean>(false);
    const [reporting, setReporting] = useState<boolean>(false);
    const [reminderForm, setReminderForm] = useState<Reminder | "new" | null>(null);
    const [picked, setPicked] = useState<Reminder | null>(null);
    // The one a notification's Done button asked for, until its sheet is closed.
    const [askedId, setAskedId] = useState<number | null>(doneReminderId);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const completing = picked ?? reminders.find((reminder) => reminder.id === askedId) ?? null;
    const unit = settings.distanceUnit;
    const name = VehicleName(vehicle);
    const description = vehicle ? VehicleDescription(vehicle) : "";
    const shown = records.length > SEARCH_FROM ? SearchMaintenance(records, search) : records;
    const expired = documents.filter((document) => HasExpired(document)).length;
    const attention = reminders.length + followUps.length;

    return (
        <Page onRefresh={refresh} refreshing={refreshing} edges={["left", "right"]}>
            <Stack.Screen options={{ title: name || Screens.vehicle.title }} />

            {loading || !vehicle ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
                    {vehicle.archivedAt && (
                        <Card className="gap-3">
                            <Text className="font-semibold">{ArchiveText(vehicle)}</Text>
                            <View className="flex-row gap-2">
                                <Button
                                    text="Sale details"
                                    icon="fa-solid fa-pen"
                                    onClick={() => router.push(AsHref(Links.archive(vehicle.id!)))}
                                    className="flex-1 bg-zinc-600 dark:bg-zinc-600"
                                />
                                <Button
                                    text="Unarchive"
                                    icon="fa-solid fa-rotate-left"
                                    onClick={unarchive}
                                    className="flex-1"
                                />
                            </View>
                        </Card>
                    )}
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

                    <View className="flex-row gap-3">
                        <StatCard
                            icon="fa-solid fa-gas-pump"
                            label={Screens.fuel.title}
                            value={FormatEconomy(AverageEconomy(fuel), unit) || "Log"}
                            onPress={() => router.push(AsHref(Links.fuel(vehicle.id!)))}
                        />
                        <StatCard
                            icon="fa-solid fa-chart-simple"
                            label={Screens.costs.title}
                            value={FormatCurrency(
                                TotalCost(AllCosts(records, fuel, expenses, CostsUntil(vehicle)))
                            )}
                            onPress={() => router.push(AsHref(Links.costs(vehicle.id!)))}
                        />
                    </View>
                    <View className="flex-row gap-3">
                        <StatCard
                            icon="fa-solid fa-file-lines"
                            label={Screens.documents.title}
                            value={
                                expired ? `${expired} expired` : String(documents.length || "Add")
                            }
                            onPress={() => router.push(AsHref(Links.documents(vehicle.id!)))}
                        />
                        <StatCard
                            icon="fa-solid fa-list-check"
                            label={Screens.specs.title}
                            value={String(specs.length || "Add")}
                            onPress={() => router.push(AsHref(Links.specs(vehicle.id!)))}
                        />
                    </View>

                    <View className="flex-row gap-3">
                        <LinkTile
                            icon="fa-solid fa-circle-dot"
                            label={Screens.tires.title}
                            onPress={() => router.push(AsHref(Links.tires(vehicle.id!)))}
                        />
                        <LinkTile
                            icon="fa-solid fa-route"
                            label={Screens.trips.title}
                            onPress={() => router.push(AsHref(Links.trips(vehicle.id!)))}
                        />
                        <LinkTile
                            icon="fa-solid fa-triangle-exclamation"
                            label={Screens.recalls.title}
                            onPress={() => router.push(AsHref(Links.recalls(vehicle.id!)))}
                        />
                        <LinkTile
                            icon="fa-solid fa-print"
                            label="Report"
                            onPress={() => setReporting(true)}
                        />
                    </View>

                    <SegmentedControl
                        label="Vehicle sections"
                        value={section}
                        onChange={setSection}
                        options={[
                            { value: "maintenance", label: "Maintenance" },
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
                                    records.length ? FormatCurrency(TotalCost(records)) : undefined
                                }
                                actions={
                                    <View className="flex-row gap-2">
                                        {records.length > 0 && (
                                            <>
                                                <Button
                                                    icon="fa-solid fa-file-csv"
                                                    title="Export maintenance to CSV"
                                                    onClick={exportHistory}
                                                    className="bg-zinc-600 px-4 dark:bg-zinc-600"
                                                />
                                                <Button
                                                    icon="fa-solid fa-print"
                                                    title="Print maintenance history"
                                                    onClick={() => setPrinting(true)}
                                                    className="bg-zinc-600 px-4 dark:bg-zinc-600"
                                                />
                                            </>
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
                            {records.length > SEARCH_FROM && (
                                <TextField
                                    label="Search"
                                    value={search}
                                    onChange={setSearch}
                                    autoCapitalize="none"
                                />
                            )}
                            {shown.length === 0 ? (
                                <EmptyState
                                    icon="fa-solid fa-screwdriver-wrench"
                                    message={
                                        records.length ? "No matches." : "No maintenance logged."
                                    }
                                />
                            ) : (
                                shown.map((record) => (
                                    <MaintenanceRow
                                        key={record.id}
                                        record={record}
                                        odometer={vehicle.odometer}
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
                                    <View className="flex-row gap-2">
                                        <Button
                                            icon="fa-solid fa-calendar-plus"
                                            title="Service schedule"
                                            onClick={() =>
                                                router.push(AsHref(Links.schedule(vehicle.id!)))
                                            }
                                            className="bg-zinc-600 dark:bg-zinc-600"
                                        />
                                        <Button
                                            text="Add"
                                            icon="fa-solid fa-plus"
                                            onClick={() => setReminderForm("new")}
                                        />
                                    </View>
                                }
                            />
                            {reminders.length === 0 ? (
                                <EmptyState icon="fa-solid fa-bell" message="No reminders." />
                            ) : (
                                reminders.map((reminder) => (
                                    <ReminderRow
                                        key={reminder.id}
                                        reminder={reminder}
                                        settings={settings}
                                        onPress={() => setReminderForm(reminder)}
                                        onDone={() => setPicked(reminder)}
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
                                            onLogRepair={() =>
                                                router.push(
                                                    AsHref(
                                                        Links.logRepair(
                                                            vehicle.id!,
                                                            followUp.itemId!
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
                                    message="No inspections."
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
                    onArchive={
                        vehicle.archivedAt
                            ? undefined
                            : () => {
                                  setEditing(false);
                                  router.push(AsHref(Links.archive(vehicle.id!)));
                              }
                    }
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
            {reporting && <ReportModal onPrint={printReport} onClose={() => setReporting(false)} />}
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
                    onClose={() => {
                        setPicked(null);
                        setAskedId(null);
                    }}
                />
            )}
        </Page>
    );
};

export default VehiclePage;
