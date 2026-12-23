import { useState } from "react";
import type { ReactNode } from "react";
import { Platform } from "react-native";
import Button from "../Elements/Button";
import Modal from "../Elements/Modal";
import type { PrintAction } from "../../Lib/Print";

/** The browser has no share sheet; its print dialog saves PDFs instead. */
const web = Platform.OS === "web";

type Props = {
    title: string;
    onPrint: (action: PrintAction) => Promise<void>;
    onClose: () => void;
    /** Nothing is picked to print. */
    disabled?: boolean;
    children: ReactNode;
};

/**
 * The sheet for printing something: its options, then straight to a printer or as a PDF to save
 * or send.
 */
const PrintSheet = ({ title, onPrint, onClose, disabled = false, children }: Props) => {
    const [busy, setBusy] = useState<PrintAction | null>(null);

    const run = async (action: PrintAction) => {
        setBusy(action);
        await onPrint(action);
        setBusy(null);
        onClose();
    };

    return (
        <Modal
            title={title}
            onClose={onClose}
            footer={
                <>
                    {!web && (
                        <Button
                            text="Share PDF"
                            icon="fa-solid fa-file-pdf"
                            onClick={() => run("share")}
                            loading={busy === "share"}
                            disabled={disabled || busy !== null}
                            className="bg-zinc-600 dark:bg-zinc-600"
                        />
                    )}
                    <Button
                        text={web ? "Print or save PDF" : "Print"}
                        icon="fa-solid fa-print"
                        onClick={() => run("print")}
                        loading={busy === "print"}
                        disabled={disabled || busy !== null}
                    />
                </>
            }
        >
            {children}
        </Modal>
    );
};

export default PrintSheet;
