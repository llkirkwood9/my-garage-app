import { Image } from "expo-image";
import { View } from "react-native";
import Badge from "../Elements/Badge";
import Card from "../Elements/Card";
import Icon from "../Elements/Icon";
import Text from "../Elements/Text";
import type { DistanceUnit } from "../../Models/Settings";
import type { VehicleSummary } from "../../Models/Vehicle";
import { FormatDistance, FormatShortDate } from "../../Lib/Format";
import { ArchiveText, VehicleDescription, VehicleName } from "../../Lib/VehicleRules";

type Props = {
    vehicle: VehicleSummary;
    unit: DistanceUnit;
    onPress: () => void;
};

/**
 * One vehicle in the garage: its photo, name, odometer, and what needs attention.
 */
const VehicleCard = ({ vehicle, unit, onPress }: Props) => {
    const name = VehicleName(vehicle);
    const description = VehicleDescription(vehicle);
    const overdue = vehicle.overdueCount ?? 0;
    const soon = vehicle.dueSoonCount ?? 0;
    const followUps = vehicle.followUpCount ?? 0;

    return (
        <Card onPress={onPress} label={name} className="flex-row items-center gap-4">
            <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-700">
                {vehicle.photoUri ? (
                    <Image
                        source={{ uri: vehicle.photoUri }}
                        style={{ width: 80, height: 80 }}
                        contentFit="cover"
                    />
                ) : (
                    <Icon
                        icon="fa-solid fa-car-side"
                        className="text-3xl text-zinc-400 dark:text-zinc-500"
                    />
                )}
            </View>
            <View className="flex-1 gap-1">
                <Text className="text-lg font-semibold" numberOfLines={1}>
                    {name}
                </Text>
                {description !== name && description !== "" && (
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400" numberOfLines={1}>
                        {description}
                    </Text>
                )}
                <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                    {[
                        FormatDistance(vehicle.odometer, unit),
                        vehicle.archivedAt
                            ? ArchiveText(vehicle)
                            : vehicle.lastServiceDate &&
                              `Serviced ${FormatShortDate(vehicle.lastServiceDate)}`,
                    ]
                        .filter(Boolean)
                        .join(" · ") || "No odometer reading yet"}
                </Text>
                {(overdue > 0 || soon > 0 || followUps > 0) && (
                    <View className="mt-1 flex-row flex-wrap gap-1.5">
                        {overdue > 0 && <Badge tone="red" text={`${overdue} overdue`} />}
                        {soon > 0 && <Badge tone="amber" text={`${soon} due soon`} />}
                        {followUps > 0 && (
                            <Badge
                                tone="sky"
                                text={`${followUps} follow-up${followUps === 1 ? "" : "s"}`}
                            />
                        )}
                    </View>
                )}
            </View>
            <Icon icon="fa-solid fa-chevron-right" className="text-zinc-400" />
        </Card>
    );
};

export default VehicleCard;
