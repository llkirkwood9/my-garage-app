import { useState } from "react";
import type { ReactNode } from "react";
import { View } from "react-native";
import Button from "./Button";
import ConfirmationModal from "./ConfirmationModal";
import Modal from "./Modal";

type Props = {
    title: string;
    /** What is being edited, for the delete button: "trip". */
    noun: string;
    /** Saves it; true closes the sheet. */
    onSave: () => Promise<boolean>;
    /** Deletes it; true closes the sheet. Left out for a new one. */
    onDelete?: () => Promise<boolean>;
    onClose: () => void;
    children: ReactNode;
};

/**
 * The sheet for adding or editing one entry in a log: its fields, Save, Cancel, and Delete for one
 * that exists.
 */
const EntryModal = ({ title, noun, onSave, onDelete, onClose, children }: Props) => {
    const [saving, setSaving] = useState<boolean>(false);
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

    const save = async () => {
        setSaving(true);
        const saved = await onSave();
        setSaving(false);
        if (saved) onClose();
    };

    return (
        <Modal
            title={title}
            onClose={onClose}
            footer={
                <>
                    {onDelete && (
                        <Button
                            icon="fa-solid fa-trash"
                            title={`Delete ${noun}`}
                            onClick={() => setConfirmDelete(true)}
                            className="mr-auto bg-red-700 dark:bg-red-600"
                        />
                    )}
                    <Button
                        text="Cancel"
                        onClick={onClose}
                        className="bg-zinc-500 dark:bg-zinc-600"
                    />
                    <Button text="Save" icon="fa-solid fa-check" onClick={save} loading={saving} />
                </>
            }
        >
            <View className="gap-3">{children}</View>
            {confirmDelete && onDelete && (
                <ConfirmationModal
                    title={`Delete ${noun}?`}
                    message="It can't be undone."
                    confirmText="Delete"
                    destructive
                    onConfirm={async () => {
                        setConfirmDelete(false);
                        if (await onDelete()) onClose();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
        </Modal>
    );
};

export default EntryModal;
