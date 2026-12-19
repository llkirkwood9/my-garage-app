import { View } from "react-native";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import type { FuelLogWithEconomy } from "../../Models/FuelLog";
import type { DistanceUnit } from "../../Models/Settings";
import { FormatCurrency, FormatDistance, FormatShortDate } from "../../Lib/Format";
import { FormatEconomy, FormatVolume } from "../../Lib/FuelRules";

type Props = {
    log: FuelLogWithEconomy;
    unit: DistanceUnit;
    onPress: () => void;
};

/**
 * One fill-up. Tap it to edit.
 */
const FuelRow = ({ log, unit, onPress }: Props) => (
    <Card
        onPress={onPress}
        label={`Fill-up ${FormatShortDate(log.fillDate)}`}
        className="flex-row items-center gap-3"
    >
        <View className="flex-1 gap-0.5">
            <Text className="text-base font-semibold">{FormatShortDate(log.fillDate)}</Text>
            <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                {[
                    FormatDistance(log.odometer, unit),
                    FormatVolume(log.volumeMilli, unit),
                    log.fullTank ? "" : "Part fill",
                ]
                    .filter(Boolean)
                    .join(" · ")}
            </Text>
        </View>
        <View className="items-end gap-0.5">
            <Text className="text-base font-semibold tabular-nums">
                {FormatCurrency(log.costCents)}
            </Text>
            <Text className="text-sm text-zinc-600 tabular-nums dark:text-zinc-300">
                {FormatEconomy(log.economy, unit)}
            </Text>
        </View>
    </Card>
);

export default FuelRow;
