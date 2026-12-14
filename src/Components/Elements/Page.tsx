import type { ReactNode } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Edge } from "react-native-safe-area-context";
import KeyboardAvoider from "./KeyboardAvoider";
import { cx } from "../../Lib/ClassNames";

type Props = {
    children: ReactNode;
    /** Classes for the content area. */
    className?: string;
    /** Pull down to refresh, when the page has something to reload. */
    onRefresh?: () => void;
    refreshing?: boolean;
    /** Safe-area edges to pad; a tab screen pads the top, a pushed screen has a header there. */
    edges?: Edge[];
    /** Drawn over the page, outside the scroll view - a floating save bar. */
    overlay?: ReactNode;
};

/**
 * The screen a page sits on: the grey background, safe areas kept clear, and a centred column on
 * a wide tablet. Scrolls, with pull-to-refresh when the page offers a reload.
 */
const Page = ({
    children,
    className = "",
    onRefresh,
    refreshing = false,
    edges,
    overlay,
}: Props) => (
    <SafeAreaView
        edges={edges ?? ["top", "left", "right"]}
        className="flex-1 bg-zinc-100 dark:bg-zinc-900"
    >
        {/* Android doesn't reliably shrink the screen for the keyboard, so the page makes room
            for it; on iOS the scroll view does that itself. */}
        <KeyboardAvoider>
            <ScrollView
                className="flex-1"
                contentContainerClassName={cx(
                    "mx-auto w-full max-w-3xl gap-4 p-4 pb-32",
                    className
                )}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
                contentInsetAdjustmentBehavior="automatic"
                refreshControl={
                    onRefresh ? (
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    ) : undefined
                }
            >
                {children}
            </ScrollView>
            {overlay && <View pointerEvents="box-none">{overlay}</View>}
        </KeyboardAvoider>
    </SafeAreaView>
);

export default Page;
