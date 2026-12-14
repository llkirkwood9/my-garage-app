import { View } from "react-native";
import Card from "../Elements/Card";
import Icon from "../Elements/Icon";
import Text from "../Elements/Text";
import type { MaintenanceRecord } from "../../Models/MaintenanceRecord";
import type { DistanceUnit } from "../../Models/Settings";
import { FormatCurrency, FormatDistance, FormatShortDate } from "../../Lib/Format";

type Props = {
    record: MaintenanceRecord;
    unit: DistanceUnit;
    onPress: () => void;
};

/**
 * One entry in a vehicle's maintenance history. Tap it to open the record and its receipts.
 */
const MaintenanceRow = ({ record, unit, onPress }: Props) => (
    <Card onPress={onPress} label={record.title} className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
            <Text className="text-base font-semibold" numberOfLines={1}>
                {record.title}
            </Text>
            <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                {[
                    FormatShortDate(record.serviceDate),
                    FormatDistance(record.odometer, unit),
                    record.shop,
                ]
                    .filter(Boolean)
                    .join(" · ")}
            </Text>
            {record.category ? (
                <Text className="text-xs text-zinc-500 dark:text-zinc-400">{record.category}</Text>
            ) : null}
        </View>
        <View className="items-end gap-1">
            {record.costCents !== null && record.costCents !== undefined && (
                <Text className="text-base font-semibold tabular-nums">
                    {FormatCurrency(record.costCents)}
                </Text>
            )}
            {(record.attachmentCount ?? 0) > 0 && (
                <View className="flex-row items-center gap-1">
                    <Icon icon="fa-solid fa-receipt" className="text-xs text-zinc-500" />
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                        {record.attachmentCount}
                    </Text>
                </View>
            )}
        </View>
    </Card>
);

export default MaintenanceRow;
