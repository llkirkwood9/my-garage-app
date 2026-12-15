import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import type { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Platform, Pressable, View } from "react-native";
import Icon from "./Icon";
import Text from "./Text";
import { useTheme } from "../../Hooks/UseTheme";
import { cx } from "../../Lib/ClassNames";
import { FormatShortDate, FromDateValue, ToDateValue } from "../../Lib/Format";

type Props = {
    label: string;
    /** The date as yyyy-mm-dd. */
    value: string;
    onChange: (value: string) => void;
    /** The latest date that can be picked, as yyyy-mm-dd. */
    maximum?: string;
    className?: string;
};

/**
 * A date with the system picker: the compact calendar button on iOS, the calendar dialog on
 * Android. The value is yyyy-mm-dd either way.
 */
const DateField = ({ label, value, onChange, maximum, className = "" }: Props) => {
    const { isDark } = useTheme();
    const date = FromDateValue(value) ?? new Date();
    const maximumDate = FromDateValue(maximum) ?? undefined;

    const changed = (event: DateTimePickerEvent, picked?: Date) => {
        if (event.type === "set" && picked) onChange(ToDateValue(picked));
    };

    return (
        <View className={cx("gap-1", className)}>
            <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {label}
            </Text>
            {Platform.OS === "web" ? (
                <View className="min-h-[48px] flex-row items-center rounded-xl border border-zinc-300 bg-white px-3 dark:border-zinc-600 dark:bg-zinc-800">
                    {/* The browser's own date picker; its value is yyyy-mm-dd already. */}
                    <input
                        type="date"
                        value={value}
                        max={maximum}
                        aria-label={label}
                        onChange={(event) => {
                            if (event.target.value) onChange(event.target.value);
                        }}
                        style={{
                            flex: 1,
                            minHeight: 46,
                            border: "none",
                            outline: "none",
                            background: "transparent",
                            fontSize: 16,
                            fontFamily: "inherit",
                            color: isDark ? "#f4f4f5" : "#18181b",
                            colorScheme: isDark ? "dark" : "light",
                        }}
                    />
                </View>
            ) : Platform.OS === "ios" ? (
                <View className="min-h-[48px] flex-row items-center rounded-xl border border-zinc-300 bg-white px-2 dark:border-zinc-600 dark:bg-zinc-800">
                    <DateTimePicker
                        value={date}
                        mode="date"
                        display="compact"
                        onChange={changed}
                        maximumDate={maximumDate}
                        themeVariant={isDark ? "dark" : "light"}
                        accessibilityLabel={label}
                    />
                </View>
            ) : (
                <Pressable
                    onPress={() =>
                        DateTimePickerAndroid.open({
                            value: date,
                            mode: "date",
                            onChange: changed,
                            maximumDate,
                        })
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`${label}, ${value ? FormatShortDate(value) : "not set"}`}
                    className="min-h-[48px] flex-row items-center justify-between rounded-xl border border-zinc-300 bg-white px-3 dark:border-zinc-600 dark:bg-zinc-800"
                >
                    <Text className="text-base">
                        {value ? FormatShortDate(value) : "Pick a date"}
                    </Text>
                    <Icon
                        icon="fa-regular fa-calendar"
                        className="text-zinc-500 dark:text-zinc-400"
                    />
                </Pressable>
            )}
        </View>
    );
};

export default DateField;
