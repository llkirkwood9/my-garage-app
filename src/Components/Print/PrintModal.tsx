import { useState } from "react";
import { Platform } from "react-native";
import Button from "../Elements/Button";
import Modal from "../Elements/Modal";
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
 * Asks how to print: straight to a printer, or as a PDF to save or send, with or without
 * attachments.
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
            <ToggleRow
                label="Include attachments"
                value={includePhotos}
                onChange={setIncludePhotos}
            />
        </Modal>
    );
};

export default PrintModal;
