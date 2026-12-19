import { View } from "react-native";
import Button from "../Elements/Button";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import type { FollowUp } from "../../Models/Inspection";
import { cx } from "../../Lib/ClassNames";
import { FormatRelativeDays, FormatShortDate } from "../../Lib/Format";
import { STATUS_LOOKS } from "../../Lib/InspectionRules";

type Props = {
    followUp: FollowUp;
    showVehicle?: boolean;
    onPress: () => void;
    onLogRepair: () => void;
    onResolve: () => void;
};

/**
 * A yellow or red inspection item waiting to be dealt with. Tap it to open the inspection.
 */
const FollowUpRow = ({ followUp, showVehicle = false, onPress, onLogRepair, onResolve }: Props) => {
    const look = STATUS_LOOKS[followUp.status ?? "Yellow"];
    return (
        <Card onPress={onPress} label={followUp.name} className="flex-row items-center gap-3">
            <View
                className={cx(
                    "h-10 w-1.5 rounded-full",
                    followUp.status === "Red" ? "bg-red-600" : "bg-amber-500"
                )}
            />
            <View className="flex-1 gap-0.5">
                <Text className="text-base font-semibold">{followUp.name}</Text>
                {showVehicle && (
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {followUp.vehicleName}
                    </Text>
                )}
                <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                    <Text className={cx("text-sm font-semibold", look.className)}>
                        {look.label}
                    </Text>{" "}
                    on {FormatShortDate(followUp.inspectionDate)}
                    {followUp.followUpDate &&
                        ` · check ${FormatShortDate(followUp.followUpDate)} (${FormatRelativeDays(followUp.followUpDate)})`}
                </Text>
                {followUp.notes ? (
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400" numberOfLines={2}>
                        {followUp.notes}
                    </Text>
                ) : null}
            </View>
            <Button
                icon="fa-solid fa-wrench"
                title="Log repair"
                onClick={onLogRepair}
                className="bg-zinc-600 px-4 dark:bg-zinc-600"
            />
            <Button
                icon="fa-solid fa-check"
                title="Mark dealt with"
                onClick={onResolve}
                className="bg-green-700 px-4 dark:bg-green-600"
            />
        </Card>
    );
};

export default FollowUpRow;
