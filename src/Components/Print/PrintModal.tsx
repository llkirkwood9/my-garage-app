import { useState } from "react";
import PrintSheet from "./PrintSheet";
import ToggleRow from "../Elements/ToggleRow";
import type { PrintAction } from "../../Lib/Print";

type Props = {
    /** What is being printed, e.g. "Maintenance history". */
    title: string;
    onPrint: (action: PrintAction, includePhotos: boolean) => Promise<void>;
    onClose: () => void;
};

/**
 * Asks how to print one thing, with or without attachments.
 */
const PrintModal = ({ title, onPrint, onClose }: Props) => {
    const [includePhotos, setIncludePhotos] = useState<boolean>(true);

    return (
        <PrintSheet
            title={`Print ${title.toLowerCase()}`}
            onPrint={(action) => onPrint(action, includePhotos)}
            onClose={onClose}
        >
            <ToggleRow
                label="Include attachments"
                value={includePhotos}
                onChange={setIncludePhotos}
            />
        </PrintSheet>
    );
};

export default PrintModal;
