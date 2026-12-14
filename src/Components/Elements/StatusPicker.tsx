import { Pressable, View } from "react-native";
import Text from "./Text";
import type { InspectionStatus } from "../../Models/Inspection";
import { cx } from "../../Lib/ClassNames";
import { STATUS_LOOKS, STATUSES } from "../../Lib/InspectionRules";

type Props = {
    value: InspectionStatus;
    onChange: (status: InspectionStatus) => void;
    /** The item, for screen readers. */
    itemName: string;
};

/**
 * Green, yellow, red or N/A for one inspection item, as four large buttons in a row.
 */
const StatusPicker = ({ value, onChange, itemName }: Props) => (
    <View
        className="flex-row gap-1.5"
        accessibilityRole="radiogroup"
        accessibilityLabel={`${itemName} status`}
    >
        {STATUSES.map((status) => {
            const look = STATUS_LOOKS[status];
            const active = status === value;
            return (
                <Pressable
                    key={status}
                    onPress={() => onChange(status)}
                    accessibilityRole="radio"
                    accessibilityLabel={look.label}
                    accessibilityState={{ checked: active }}
                    className={cx(
                        "min-h-[48px] flex-1 items-center justify-center rounded-xl border",
                        active
                            ? cx(look.activeClassName, "border-transparent")
                            : "border-zinc-300 bg-white active:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:active:bg-zinc-700"
                    )}
                >
                    <Text
                        className={cx("text-sm font-bold", active ? "text-white" : look.className)}
                    >
                        {status === "NA" ? "N/A" : look.label}
                    </Text>
                </Pressable>
            );
        })}
    </View>
);

export default StatusPicker;
