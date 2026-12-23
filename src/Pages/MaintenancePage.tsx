import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import PrintModal from "../Components/Print/PrintModal";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import ConfirmationModal from "../Components/Elements/ConfirmationModal";
import DateField from "../Components/Elements/DateField";
import DiscardChanges from "../Components/Elements/DiscardChanges";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import AttachmentStrip from "../Components/Elements/AttachmentStrip";
import SaveBar from "../Components/Elements/SaveBar";
import SelectField from "../Components/Elements/SelectField";
import SuggestField from "../Components/Elements/SuggestField";
import Text from "../Components/Elements/Text";
import TextArea from "../Components/Elements/TextArea";
import TextField from "../Components/Elements/TextField";
import ToggleRow from "../Components/Elements/ToggleRow";
import ServicesCard from "../Components/Maintenance/ServicesCard";
import { useMaintenanceEditor } from "../Hooks/useMaintenanceEditor";
import { useSuggestions } from "../Hooks/UseSuggestions";
import { Today } from "../Lib/Format";
import { Limits } from "../Lib/Limits";
import { CategoryOptions } from "../Lib/MaintenanceRules";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
    recordId: number | null;
    /** For a new record, the yellow or red inspection item it fixes. */
    repairedItemId?: number | null;
};

/**
 * One maintenance record: what was done, when, at what reading, what it cost, and the receipts.
 */
const MaintenancePage = ({ vehicleId, recordId, repairedItemId }: Props) => {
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
        addService,
        changeService,
        removeService,
        addAttachments,
        removeAttachment,
        save,
        deleteRecord,
        print,
    } = useMaintenanceEditor(vehicleId, recordId, repairedItemId);
    const suggestions = useSuggestions();
    const itemized = form.items.length > 0;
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
                        {itemized ? (
                            <TextField
                                label="Title (optional)"
                                value={form.title}
                                onChange={(value) => setField("title", value)}
                                maxLength={Limits.title}
                            />
                        ) : (
                            <>
                                <SuggestField
                                    label="Service"
                                    value={form.title}
                                    onChange={(value) => setField("title", value)}
                                    onPick={(name) => {
                                        setField("title", name);
                                        const used = suggestions.services.find(
                                            (service) => service.name === name
                                        );
                                        if (!form.category && used)
                                            setField("category", used.category);
                                    }}
                                    suggestions={suggestions.services.map((s) => s.name)}
                                    placeholder="Oil and filter change"
                                    maxLength={Limits.title}
                                    autoFocus={isNew}
                                />
                                <SelectField
                                    label="Category"
                                    value={form.category}
                                    options={CategoryOptions(form.category)}
                                    onChange={(value) => setField("category", value)}
                                />
                            </>
                        )}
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
                            {!itemized && (
                                <TextField
                                    label="Cost"
                                    value={form.cost}
                                    onChange={(value) => setField("cost", value)}
                                    inputMode="decimal"
                                    placeholder="0.00"
                                    className="flex-1"
                                />
                            )}
                            <SuggestField
                                label="Shop"
                                value={form.shop}
                                onChange={(value) => setField("shop", value)}
                                suggestions={suggestions.shops}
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
                            placeholder="Parts used, oil type..."
                        />
                    </Card>

                    {itemized ? (
                        <ServicesCard
                            services={form.items}
                            suggestions={suggestions.services}
                            onChange={changeService}
                            onAdd={addService}
                            onRemove={removeService}
                        />
                    ) : (
                        <Button
                            text="Add another service"
                            icon="fa-solid fa-plus"
                            onClick={addService}
                            className="self-start bg-zinc-600 dark:bg-zinc-600"
                        />
                    )}

                    <Card className="gap-3">
                        <ToggleRow
                            label="Warranty"
                            value={form.warranty}
                            onChange={(value) => setField("warranty", value)}
                        />
                        {form.warranty && (
                            <>
                                <ToggleRow
                                    label="Has an end date"
                                    value={form.warrantyByDate}
                                    onChange={(value) => setField("warrantyByDate", value)}
                                />
                                <View className="flex-row gap-3">
                                    {form.warrantyByDate && (
                                        <DateField
                                            label="Ends on"
                                            value={form.warrantyDate}
                                            onChange={(value) => setField("warrantyDate", value)}
                                            className="flex-1"
                                        />
                                    )}
                                    <TextField
                                        label={`Ends at (${settings.distanceUnit})`}
                                        value={form.warrantyOdometer}
                                        onChange={(value) => setField("warrantyOdometer", value)}
                                        inputMode="numeric"
                                        className="flex-1"
                                    />
                                </View>
                            </>
                        )}
                    </Card>

                    <Card>
                        <AttachmentStrip
                            label="Receipts"
                            attachments={form.attachments}
                            onAdd={addAttachments}
                            onRemove={removeAttachment}
                            max={Limits.attachments}
                        />
                    </Card>
                </>
            )}

            <DiscardChanges changes={unsavedChanges} />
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
