import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
    children: ReactNode;
};

/**
 * The bar pinned to the bottom of an editing screen, holding Save and its neighbours.
 */
const SaveBar = ({ children }: Props) => {
    const insets = useSafeAreaInsets();
    return (
        <View
            className="absolute inset-x-0 bottom-0 border-t border-zinc-200 bg-white/95 px-4 pt-3 dark:border-zinc-700 dark:bg-zinc-900/95"
            style={{ paddingBottom: Math.max(12, insets.bottom) }}
        >
            <View className="mx-auto w-full max-w-3xl flex-row gap-2">{children}</View>
        </View>
    );
};

export default SaveBar;
