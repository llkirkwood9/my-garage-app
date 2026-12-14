import type { ReactNode } from "react";
import { View } from "react-native";
import Text from "./Text";

type Props = {
    title: string;
    subtitle?: string;
    /** A button or two on the right. */
    actions?: ReactNode;
};

/**
 * A tab screen's large title, with its main action beside it.
 */
const PageHeader = ({ title, subtitle, actions }: Props) => (
    <View className="flex-row items-center justify-between gap-3 pt-2">
        <View className="flex-1">
            <Text className="text-3xl font-bold" accessibilityRole="header">
                {title}
            </Text>
            {subtitle && (
                <Text className="text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</Text>
            )}
        </View>
        {actions}
    </View>
);

export default PageHeader;
