import { Pressable, View } from "react-native";
import Text from "./Text";
import { cx } from "../../Lib/ClassNames";

type Props<T extends string> = {
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
    /** What a screen reader calls the group. */
    label: string;
};

/**
 * A row of mutually exclusive choices, such as the sections of the vehicle screen.
 */
function SegmentedControl<T extends string>({ value, options, onChange, label }: Props<T>) {
    return (
        <View
            accessibilityRole="tablist"
            accessibilityLabel={label}
            className="flex-row rounded-xl bg-zinc-200 p-1 dark:bg-zinc-800"
        >
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <Pressable
                        key={option.value}
                        onPress={() => onChange(option.value)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        className={cx(
                            "min-h-[44px] flex-1 items-center justify-center rounded-lg px-2",
                            active && "bg-white raised-sm dark:bg-zinc-600"
                        )}
                    >
                        <Text
                            numberOfLines={1}
                            className={cx(
                                "text-sm font-semibold",
                                active
                                    ? "text-zinc-900 dark:text-white"
                                    : "text-zinc-600 dark:text-zinc-300"
                            )}
                        >
                            {option.label}
                        </Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

export default SegmentedControl;
