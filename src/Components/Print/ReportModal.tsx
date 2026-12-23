import { useState } from "react";
import { View } from "react-native";
import PrintSheet from "./PrintSheet";
import ToggleRow from "../Elements/ToggleRow";
import type { PrintAction } from "../../Lib/Print";
import type { ReportSections } from "../../Lib/Reports";

type Props = {
    onPrint: (action: PrintAction, sections: ReportSections) => Promise<void>;
    onClose: () => void;
};

const LABELS: Record<keyof ReportSections, string> = {
    specs: "Specs & parts",
    maintenance: "Maintenance history",
    inspection: "Latest inspection",
    costs: "Costs",
    photos: "Attachments",
};

/**
 * Asks what goes in a vehicle's full report. Without costs, no prices show anywhere in it.
 */
const ReportModal = ({ onPrint, onClose }: Props) => {
    const [sections, setSections] = useState<ReportSections>({
        specs: true,
        maintenance: true,
        inspection: true,
        costs: true,
        photos: false,
    });

    return (
        <PrintSheet
            title="Vehicle report"
            onPrint={(action) => onPrint(action, sections)}
            onClose={onClose}
            disabled={
                !sections.specs && !sections.maintenance && !sections.inspection && !sections.costs
            }
        >
            <View>
                {(Object.keys(LABELS) as (keyof ReportSections)[]).map((section) => (
                    <ToggleRow
                        key={section}
                        label={LABELS[section]}
                        value={sections[section]}
                        onChange={(on) => setSections((current) => ({ ...current, [section]: on }))}
                    />
                ))}
            </View>
        </PrintSheet>
    );
};

export default ReportModal;
