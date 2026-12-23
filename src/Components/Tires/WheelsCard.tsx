import { View } from "react-native";
import Badge from "../Elements/Badge";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import type { DistanceUnit } from "../../Models/Settings";
import type { TireLog } from "../../Models/TireLog";
import { FormatTread, PressureUnit, TreadState, WHEELS } from "../../Lib/TireRules";

type Props = {
    log: TireLog;
    unit: DistanceUnit;
};

/**
 * The four wheels as last measured, laid out as they sit on the vehicle.
 */
const WheelsCard = ({ log, unit }: Props) => (
    <Card className="flex-row flex-wrap">
        {WHEELS.map(({ wheel, label }) => {
            const { tread, pressure } = log.wheels![wheel];
            const state = TreadState(tread, unit);
            return (
                <View key={wheel} className="w-1/2 gap-0.5 p-2">
                    <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                        {label}
                    </Text>
                    <View className="flex-row flex-wrap items-center gap-2">
                        <Text className="text-lg font-semibold tabular-nums">
                            {FormatTread(tread, unit) || "-"}
                        </Text>
                        {state && <Badge text={state} tone={state === "Low" ? "amber" : "red"} />}
                    </View>
                    {typeof pressure === "number" && (
                        <Text className="text-sm text-zinc-600 tabular-nums dark:text-zinc-300">
                            {pressure} {PressureUnit(unit)}
                        </Text>
                    )}
                </View>
            );
        })}
    </Card>
);

export default WheelsCard;
