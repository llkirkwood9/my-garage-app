import { router, Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import InspectionItemCard from "../Components/Inspections/InspectionItemCard";
import PrintModal from "../Components/Print/PrintModal";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import ConfirmationModal from "../Components/Elements/ConfirmationModal";
import DateField from "../Components/Elements/DateField";
import DiscardChanges from "../Components/Elements/DiscardChanges";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SaveBar from "../Components/Elements/SaveBar";
import SectionHeader from "../Components/Elements/SectionHeader";
import Text from "../Components/Elements/Text";
import TextArea from "../Components/Elements/TextArea";
import TextField from "../Components/Elements/TextField";
import { useInspectionEditor } from "../Hooks/useInspectionEditor";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import { FormatShortDate, Today } from "../Lib/Format";
import { CountStatuses } from "../Lib/InspectionRules";
import { Limits } from "../Lib/Limits";
import { AsHref, Links } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
    inspectionId: number | null;
};

/**
 * One inspection: the date and reading, then each item marked green, yellow, red or N/A with its
 * notes and attachments. Yellow and red items get a follow-up reminder.
 */
const InspectionPage = ({ vehicleId, inspectionId }: Props) => {
    const {
        vehicle,
        form,
        loading,
        saving,
        notFound,
        unsavedChanges,
        isNew,
        settings,
        refreshResolved,
        setField,
        setItem,
        setStatus,
        addItem,
        removeItem,
        markRestGood,
        addAttachments,
        removeAttachment,
        save,
        deleteInspection,
        print,
    } = useInspectionEditor(vehicleId, inspectionId);
    useRefreshOnFocus(refreshResolved);
    const [newItem, setNewItem] = useState<string>("");
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
    const [printing, setPrinting] = useState<boolean>(false);

    if (notFound) return <NotFoundPage what="That inspection" />;

    const counts = CountStatuses(form.items);

    return (
        <Page
            edges={["left", "right"]}
            overlay={
                !loading && (
                    <SaveBar>
                        {!isNew && (
                            <Button
                                icon="fa-solid fa-trash"
                                title="Delete inspection"
                                onClick={() => setConfirmDelete(true)}
                                className="bg-red-700 dark:bg-red-600"
                            />
                        )}
                        <Button
                            icon="fa-solid fa-print"
                            title="Print inspection"
                            onClick={() => setPrinting(true)}
                            className="bg-zinc-600 dark:bg-zinc-600"
                        />
                        <Button
                            text="Save inspection"
                            icon="fa-solid fa-check"
                            onClick={save}
                            loading={saving}
                            className="flex-1"
                        />
                    </SaveBar>
                )
            }
        >
            <Stack.Screen
                options={{
                    title: isNew
                        ? "New inspection"
                        : `Inspection ${FormatShortDate(form.inspectionDate)}`,
                }}
            />

            {loading ? (
                <ListSkeleton rows={6} />
            ) : (
                <>
                    {vehicle && (
                        <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                            {VehicleName(vehicle)}
                        </Text>
                    )}
                    <Card className="gap-3">
                        <View className="flex-row gap-3">
                            <DateField
                                label="Date"
                                value={form.inspectionDate}
                                onChange={(value) => setField("inspectionDate", value)}
                                maximum={Today()}
                                className="flex-1"
                            />
                            <TextField
                                label={`Odometer (${settings.distanceUnit})`}
                                value={form.odometer}
                                onChange={(value) => setField("odometer", value)}
                                inputMode="numeric"
                                className="flex-1"
                            />
                        </View>
                        <TextField
                            label="Inspected by"
                            value={form.inspector}
                            onChange={(value) => setField("inspector", value)}
                            maxLength={Limits.inspector}
                            autoCapitalize="words"
                        />
                        <TextArea
                            label="Notes"
                            value={form.notes}
                            onChange={(value) => setField("notes", value)}
                            maxLength={Limits.notes}
                        />
                    </Card>

                    <SectionHeader
                        title="Items"
                        detail={`${counts.Green} good · ${counts.Yellow} watch · ${counts.Red} needs work`}
                        actions={
                            counts.NA > 0 ? (
                                <Button
                                    text="Rest good"
                                    icon="fa-solid fa-check-double"
                                    title="Mark every item still N/A as good"
                                    onClick={markRestGood}
                                    className="bg-green-700 dark:bg-green-600"
                                />
                            ) : undefined
                        }
                    />

                    {form.items.map((item) => (
                        <InspectionItemCard
                            key={item.key}
                            item={item}
                            inspectionDate={form.inspectionDate}
                            settings={settings}
                            onChange={(changes) => setItem(item.key, changes)}
                            onStatus={(status) => setStatus(item.key, status)}
                            onAddAttachments={(source) => addAttachments(item.key, source)}
                            onRemoveAttachment={(attachment) =>
                                removeAttachment(item.key, attachment)
                            }
                            onRemove={() => removeItem(item.key)}
                            onLogRepair={
                                item.id
                                    ? () =>
                                          router.push(AsHref(Links.logRepair(vehicleId!, item.id!)))
                                    : undefined
                            }
                        />
                    ))}

                    <Card className="flex-row items-end gap-2">
                        <TextField
                            label="Add an item"
                            value={newItem}
                            onChange={setNewItem}
                            placeholder="Trailer hitch"
                            maxLength={Limits.itemName}
                            onSubmit={() => {
                                addItem(newItem);
                                setNewItem("");
                            }}
                            className="flex-1"
                        />
                        <Button
                            icon="fa-solid fa-plus"
                            title="Add item"
                            onClick={() => {
                                addItem(newItem);
                                setNewItem("");
                            }}
                            disabled={!newItem.trim()}
                        />
                    </Card>
                </>
            )}

            <DiscardChanges changes={unsavedChanges} />
            {confirmDelete && (
                <ConfirmationModal
                    title="Delete inspection?"
                    message="This inspection, its attachments and its follow-up reminders will be deleted. It can't be undone."
                    confirmText="Delete"
                    destructive
                    onConfirm={() => {
                        setConfirmDelete(false);
                        deleteInspection();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
            {printing && (
                <PrintModal title="Inspection" onPrint={print} onClose={() => setPrinting(false)} />
            )}
        </Page>
    );
};

export default InspectionPage;
