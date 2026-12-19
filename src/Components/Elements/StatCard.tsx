import { View } from "react-native";
import Card from "./Card";
import Icon from "./Icon";
import Text from "./Text";

type Props = {
    icon: string;
    label: string;
    value: string;
    onPress: () => void;
};

/**
 * A figure that opens the screen behind it. Two sit side by side.
 */
const StatCard = ({ icon, label, value, onPress }: Props) => (
    <Card onPress={onPress} label={`${label}, ${value}`} className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
            <Icon icon={icon} className="text-sm text-zinc-500 dark:text-zinc-400" />
            <Text className="flex-1 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {label}
            </Text>
            <Icon icon="fa-solid fa-chevron-right" className="text-xs text-zinc-400" />
        </View>
        <Text className="text-lg font-semibold tabular-nums" numberOfLines={1}>
            {value}
        </Text>
    </Card>
);

export default StatCard;
