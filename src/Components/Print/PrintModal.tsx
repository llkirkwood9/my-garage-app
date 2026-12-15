import { useState } from "react";
import { Platform, View } from "react-native";
import Button from "../Elements/Button";
import Modal from "../Elements/Modal";
import Text from "../Elements/Text";
import ToggleRow from "../Elements/ToggleRow";
import type { PrintAction } from "../../Lib/Print";

/** The browser has no share sheet; its print dialog saves PDFs instead. */
const web = Platform.OS === "web";

type Props = {
    /** What is being printed, e.g. "Maintenance history". */
    title: string;
    onPrint: (action: PrintAction, includePhotos: boolean) => Promise<void>;
    onClose: () => void;
};

/**
 * Asks how to print: straight to a printer, or as a PDF to save or send, with or without photos.
 */
const PrintModal = ({ title, onPrint, onClose }: Props) => {
    const [includePhotos, setIncludePhotos] = useState<boolean>(true);
    const [busy, setBusy] = useState<PrintAction | null>(null);

    const run = async (action: PrintAction) => {
        setBusy(action);
        await onPrint(action, includePhotos);
        setBusy(null);
        onClose();
    };

    return (
        <Modal
            title={`Print ${title.toLowerCase()}`}
            onClose={onClose}
            footer={
                <>
                    {!web && (
                        <Button
                            text="Share PDF"
                            icon="fa-solid fa-file-pdf"
                            onClick={() => run("share")}
                            loading={busy === "share"}
                            disabled={busy !== null}
                            className="bg-zinc-600 dark:bg-zinc-600"
                        />
                    )}
                    <Button
                        text={web ? "Print or save PDF" : "Print"}
                        icon="fa-solid fa-print"
                        onClick={() => run("print")}
                        loading={busy === "print"}
                        disabled={busy !== null}
                    />
                </>
            }
        >
            <View className="gap-3">
                <ToggleRow
                    label="Include photos"
                    hint="Receipts and inspection photos, printed under each entry."
                    value={includePhotos}
                    onChange={setIncludePhotos}
                />
                <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                    {web
                        ? "To keep a PDF, choose Save as PDF as the printer."
                        : "Share PDF saves the report to Files or sends it by email or message."}
                </Text>
            </View>
        </Modal>
    );
};

export default PrintModal;
