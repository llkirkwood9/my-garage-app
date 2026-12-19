import type { ReactNode } from "react";
import { View } from "react-native";
import Text from "./Text";
import { cx } from "../../Lib/ClassNames";

type Props = {
    title: string;
    /** A count or total beside the title. */
    detail?: string;
    actions?: ReactNode;
    className?: string;
};

/**
 * The heading over a list on a page, with its buttons to the right.
 */
const SectionHeader = ({ title, detail, actions, className = "" }: Props) => (
    <View className={cx("min-h-[48px] flex-row items-center justify-between gap-2", className)}>
        <View className="flex-1 flex-row items-baseline gap-2">
            <Text className="text-lg font-semibold" accessibilityRole="header">
                {title}
            </Text>
            {detail ? (
                <Text className="text-sm text-zinc-500 dark:text-zinc-400">{detail}</Text>
            ) : null}
        </View>
        {actions}
    </View>
);

export default SectionHeader;
