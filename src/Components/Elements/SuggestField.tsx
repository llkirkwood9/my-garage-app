import { useState } from "react";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import Text from "./Text";
import TextField from "./TextField";
import { cx } from "../../Lib/ClassNames";

type Props = Omit<ComponentProps<typeof TextField>, "onFocus" | "onBlur"> & {
    /** What to offer, best first. */
    suggestions: string[];
    /** Called instead of onChange when one is tapped. */
    onPick?: (value: string) => void;
};

const SHOWN = 4;

/**
 * A text box that offers what was typed before, as buttons under it while it's being filled in.
 */
const SuggestField = ({ suggestions, onPick, className = "", ...field }: Props) => {
    const [open, setOpen] = useState<boolean>(false);
    const typed = field.value.trim().toLowerCase();
    const matches = suggestions
        .filter((s) => s.toLowerCase().includes(typed) && s.toLowerCase() !== typed)
        .slice(0, SHOWN);

    return (
        <View className={cx("gap-2", className)}>
            <TextField
                {...field}
                onFocus={() => setOpen(true)}
                // Leaving the box comes before the tap on a suggestion, which must still be there.
                onBlur={() => setTimeout(() => setOpen(false), 200)}
            />
            {open && matches.length > 0 && (
                <View className="flex-row flex-wrap gap-2">
                    {matches.map((match) => (
                        <Pressable
                            key={match}
                            onPress={() => {
                                (onPick ?? field.onChange)(match);
                                setOpen(false);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`Use ${match}`}
                            className="min-h-[40px] max-w-full justify-center rounded-full border border-green-600 px-3 active:bg-green-50 dark:border-green-500 dark:active:bg-green-950"
                        >
                            <Text
                                numberOfLines={1}
                                className="text-sm font-semibold text-green-700 dark:text-green-300"
                            >
                                {match}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            )}
        </View>
    );
};

export default SuggestField;
