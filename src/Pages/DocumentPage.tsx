import { Stack } from "expo-router";
import { useState } from "react";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import ConfirmationModal from "../Components/Elements/ConfirmationModal";
import DateField from "../Components/Elements/DateField";
import DiscardChanges from "../Components/Elements/DiscardChanges";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import AttachmentStrip from "../Components/Elements/AttachmentStrip";
import SaveBar from "../Components/Elements/SaveBar";
import Text from "../Components/Elements/Text";
import TextArea from "../Components/Elements/TextArea";
import TextField from "../Components/Elements/TextField";
import ToggleRow from "../Components/Elements/ToggleRow";
import { useDocumentEditor } from "../Hooks/useDocumentEditor";
import { Limits } from "../Lib/Limits";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
    documentId: number | null;
};

/**
 * One document: its name, when it expires, notes and attachments.
 */
const DocumentPage = ({ vehicleId, documentId }: Props) => {
    const {
        vehicle,
        form,
        loading,
        saving,
        notFound,
        unsavedChanges,
        isNew,
        setField,
        addAttachments,
        removeAttachment,
        save,
        deleteDocument,
    } = useDocumentEditor(vehicleId, documentId);
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

    if (notFound) return <NotFoundPage what="That document" />;

    return (
        <Page
            edges={["left", "right"]}
            overlay={
                !loading && (
                    <SaveBar>
                        {!isNew && (
                            <Button
                                icon="fa-solid fa-trash"
                                title="Delete document"
                                onClick={() => setConfirmDelete(true)}
                                className="bg-red-700 dark:bg-red-600"
                            />
                        )}
                        <Button
                            text="Save"
                            icon="fa-solid fa-check"
                            onClick={save}
                            loading={saving}
                            className="flex-1"
                        />
                    </SaveBar>
                )
            }
        >
            <Stack.Screen options={{ title: isNew ? "New document" : form.title || "Document" }} />

            {loading ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {VehicleName(vehicle)}
                    </Text>
                    <Card className="gap-3">
                        <TextField
                            label="Document"
                            value={form.title}
                            onChange={(value) => setField("title", value)}
                            placeholder="Insurance"
                            maxLength={Limits.title}
                            autoFocus={isNew}
                        />
                        <ToggleRow
                            label="Expires"
                            value={form.expires}
                            onChange={(value) => setField("expires", value)}
                        />
                        {form.expires && (
                            <DateField
                                label="Expiry date"
                                value={form.expiryDate}
                                onChange={(value) => setField("expiryDate", value)}
                            />
                        )}
                        <TextArea
                            label="Notes"
                            value={form.notes}
                            onChange={(value) => setField("notes", value)}
                            maxLength={Limits.notes}
                            rows={3}
                        />
                    </Card>
                    <Card>
                        <AttachmentStrip
                            label="Attachments"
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
                    title="Delete document?"
                    message="This document and its attachments will be deleted. It can't be undone."
                    confirmText="Delete"
                    destructive
                    onConfirm={() => {
                        setConfirmDelete(false);
                        deleteDocument();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
        </Page>
    );
};

export default DocumentPage;
