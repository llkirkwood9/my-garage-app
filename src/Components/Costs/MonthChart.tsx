import { useState } from "react";
import { Pressable, View } from "react-native";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import { cx } from "../../Lib/ClassNames";
import { FormatCurrency, FormatMonth } from "../../Lib/Format";
import type { MonthCost } from "../../Lib/CostRules";

type Props = {
    months: MonthCost[];
};

const HEIGHT = 120;

/**
 * Spending by month, as bars. Tapping one shows its amount; until then it's the latest month
 * anything was spent.
 */
const MonthChart = ({ months }: Props) => {
    const [picked, setPicked] = useState<string | null>(null);
    const highest = Math.max(...months.map((m) => m.costCents));
    const shown =
        months.find((m) => m.month === picked) ??
        months.findLast((m) => m.costCents > 0) ??
        months.at(-1);
    if (!shown || highest <= 0) return null;

    return (
        <Card className="gap-3">
            <View className="flex-row items-baseline justify-between gap-3">
                <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                    {FormatMonth(shown.month)}
                </Text>
                <Text className="text-lg font-semibold tabular-nums">
                    {FormatCurrency(shown.costCents)}
                </Text>
            </View>
            <View className="flex-row border-b border-zinc-300 dark:border-zinc-600">
                {months.map(({ month, costCents }) => (
                    <Pressable
                        key={month}
                        onPress={() => setPicked(month)}
                        accessibilityRole="button"
                        accessibilityLabel={`${FormatMonth(month)}, ${FormatCurrency(costCents)}`}
                        accessibilityState={{ selected: month === shown.month }}
                        style={{ height: HEIGHT }}
                        className="flex-1 items-center justify-end px-px"
                    >
                        <View
                            className={cx(
                                "w-full max-w-[28px] rounded-t bg-green-600 dark:bg-green-500",
                                month !== shown.month && "opacity-50"
                            )}
                            style={{
                                height:
                                    costCents > 0 ? Math.max(3, (costCents / highest) * HEIGHT) : 0,
                            }}
                        />
                    </Pressable>
                ))}
            </View>
            <View className="-mt-2 flex-row">
                {months.map(({ month }) => (
                    <Text
                        key={month}
                        numberOfLines={1}
                        className={cx(
                            "flex-1 text-center text-xs",
                            month === shown.month
                                ? "font-semibold"
                                : "text-zinc-500 dark:text-zinc-400"
                        )}
                    >
                        {/* The first letter is all that fits twelve across a phone. */}
                        {FormatMonth(month).slice(0, 1)}
                    </Text>
                ))}
            </View>
        </Card>
    );
};

export default MonthChart;
