import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import PrintModal from "../Components/Print/PrintModal";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import ConfirmationModal from "../Components/Elements/ConfirmationModal";
import DateField from "../Components/Elements/DateField";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import PhotoStrip from "../Components/Elements/PhotoStrip";
import SaveBar from "../Components/Elements/SaveBar";
import SelectField from "../Components/Elements/SelectField";
import Text from "../Components/Elements/Text";
import TextArea from "../Components/Elements/TextArea";
import TextField from "../Components/Elements/TextField";
import { useMaintenanceEditor } from "../Hooks/useMaintenanceEditor";
import { Today } from "../Lib/Format";
import { Limits } from "../Lib/Limits";
import { MAINTENANCE_CATEGORIES } from "../Lib/MaintenanceRules";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
    recordId: number | null;
};

/**
 * One maintenance record: what was done, when, at what reading, what it cost, and the receipts.
 */
const MaintenancePage = ({ vehicleId, recordId }: Props) => {
    const {
        vehicle,
        form,
        loading,
        saving,
        notFound,
        unsavedChanges,
        isNew,
        settings,
        setField,
        addPhotos,
        removePhoto,
        save,
        deleteRecord,
        print,
    } = useMaintenanceEditor(vehicleId, recordId);
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
    const [printing, setPrinting] = useState<boolean>(false);

    if (notFound) return <NotFoundPage what="That record" />;

    return (
        <Page
            edges={["left", "right"]}
            overlay={
                !loading && (
                    <SaveBar>
                        {!isNew && (
                            <Button
                                icon="fa-solid fa-trash"
                                title="Delete record"
                                onClick={() => setConfirmDelete(true)}
                                className="bg-red-700 dark:bg-red-600"
                            />
                        )}
                        <Button
                            icon="fa-solid fa-print"
                            title="Print record"
                            onClick={() => setPrinting(true)}
                            className="bg-zinc-600 dark:bg-zinc-600"
                        />
                        <Button
                            text={isNew ? "Save record" : "Save"}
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
                options={{ title: isNew ? "Log maintenance" : form.title || "Maintenance" }}
            />

            {loading ? (
                <ListSkeleton rows={5} />
            ) : (
                <>
                    {vehicle && (
                        <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                            {VehicleName(vehicle)}
                        </Text>
                    )}
                    <Card className="gap-3">
                        <TextField
                            label="Service"
                            value={form.title}
                            onChange={(value) => setField("title", value)}
                            placeholder="Oil and filter change"
                            maxLength={Limits.title}
                            autoFocus={isNew}
                        />
                        <SelectField
                            label="Category"
                            value={form.category}
                            options={[
                                { value: "", label: "None" },
                                ...MAINTENANCE_CATEGORIES.map((category) => ({
                                    value: category,
                                    label: category,
                                })),
                                ...(form.category && !MAINTENANCE_CATEGORIES.includes(form.category)
                                    ? [{ value: form.category, label: form.category }]
                                    : []),
                            ]}
                            onChange={(value) => setField("category", value)}
                        />
                        <View className="flex-row gap-3">
                            <DateField
                                label="Date"
                                value={form.serviceDate}
                                onChange={(value) => setField("serviceDate", value)}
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
                        <View className="flex-row gap-3">
                            <TextField
                                label="Cost"
                                value={form.cost}
                                onChange={(value) => setField("cost", value)}
                                inputMode="decimal"
                                placeholder="0.00"
                                className="flex-1"
                            />
                            <TextField
                                label="Shop"
                                value={form.shop}
                                onChange={(value) => setField("shop", value)}
                                placeholder="Did it myself"
                                maxLength={Limits.shop}
                                className="flex-1"
                            />
                        </View>
                        <TextArea
                            label="Notes"
                            value={form.notes}
                            onChange={(value) => setField("notes", value)}
                            maxLength={Limits.notes}
                            rows={3}
                            placeholder="Parts used, oil type, warranty..."
                        />
                    </Card>

                    <Card>
                        <PhotoStrip
                            label="Receipts"
                            attachments={form.attachments}
                            onAdd={addPhotos}
                            onRemove={removePhoto}
                            max={Limits.photos}
                        />
                    </Card>
                </>
            )}

            {unsavedChanges.confirming && (
                <ConfirmationModal
                    title="Discard changes?"
                    message="Your changes haven't been saved."
                    confirmText="Discard"
                    cancelText="Keep editing"
                    destructive
                    onConfirm={unsavedChanges.discard}
                    onCancel={unsavedChanges.keepEditing}
                />
            )}
            {confirmDelete && (
                <ConfirmationModal
                    title="Delete record?"
                    message="This record and its receipts will be deleted. It can't be undone."
                    confirmText="Delete"
                    destructive
                    onConfirm={() => {
                        setConfirmDelete(false);
                        deleteRecord();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
            {printing && (
                <PrintModal
                    title="Maintenance record"
                    onPrint={print}
                    onClose={() => setPrinting(false)}
                />
            )}
        </Page>
    );
};

export default MaintenancePage;
