import { View } from "react-native";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import type { Inspection } from "../../Models/Inspection";
import type { DistanceUnit } from "../../Models/Settings";
import { FormatDistance, FormatShortDate } from "../../Lib/Format";

type Props = {
    inspection: Inspection;
    unit: DistanceUnit;
    onPress: () => void;
};

/**
 * A coloured dot with a count beside it.
 */
const Count = ({
    count,
    className,
    label,
}: {
    count: number;
    className: string;
    label: string;
}) => (
    <View className="flex-row items-center gap-1" accessibilityLabel={`${count} ${label}`}>
        <View className={`h-3 w-3 rounded-full ${className}`} />
        <Text className="text-sm tabular-nums">{count}</Text>
    </View>
);

/**
 * One past inspection: when, at what reading, and how many items were green, yellow and red.
 */
const InspectionRow = ({ inspection, unit, onPress }: Props) => (
    <Card
        onPress={onPress}
        label={`Inspection ${FormatShortDate(inspection.inspectionDate)}`}
        className="gap-2"
    >
        <View className="flex-row items-baseline justify-between gap-2">
            <Text className="text-base font-semibold">
                {FormatShortDate(inspection.inspectionDate)}
            </Text>
            <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                {FormatDistance(inspection.odometer, unit)}
            </Text>
        </View>
        <View className="flex-row items-center gap-4">
            <Count count={inspection.greenCount ?? 0} className="bg-green-600" label="good" />
            <Count count={inspection.yellowCount ?? 0} className="bg-amber-500" label="watch" />
            <Count count={inspection.redCount ?? 0} className="bg-red-600" label="needs work" />
            {inspection.inspector ? (
                <Text
                    className="ml-auto text-sm text-zinc-500 dark:text-zinc-400"
                    numberOfLines={1}
                >
                    {inspection.inspector}
                </Text>
            ) : null}
        </View>
    </Card>
);

export default InspectionRow;
