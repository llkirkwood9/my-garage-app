import type { ReactNode } from "react";
import { View } from "react-native";
import Icon from "./Icon";
import Text from "./Text";

type Props = {
    icon: string;
    message: string;
    /** A button to start, under the message. */
    action?: ReactNode;
};

/**
 * What an empty list shows instead: an icon, a line saying what goes here, and how to add one.
 */
const EmptyState = ({ icon, message, action }: Props) => (
    <View className="items-center gap-3 rounded-2xl border border-dashed border-zinc-300 px-4 py-8 dark:border-zinc-700">
        <Icon icon={icon} className="text-3xl text-zinc-400 dark:text-zinc-500" />
        <Text className="text-center text-sm text-zinc-500 dark:text-zinc-400">{message}</Text>
        {action}
    </View>
);

export default EmptyState;
