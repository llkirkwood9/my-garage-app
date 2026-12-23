import { View } from "react-native";
import Badge from "../Elements/Badge";
import type { BadgeTone } from "../Elements/Badge";
import Button from "../Elements/Button";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import type { Reminder } from "../../Models/Reminder";
import type { Settings } from "../../Models/Settings";
import { FormatDistance, FormatRelativeDays, FormatShortDate, Today } from "../../Lib/Format";
import { ReminderStateOf } from "../../Lib/ReminderRules";
import type { ReminderState } from "../../Lib/ReminderRules";

const looks: Record<ReminderState, { text: string; tone: BadgeTone }> = {
    Overdue: { text: "Due", tone: "red" },
    DueSoon: { text: "Due soon", tone: "amber" },
    Upcoming: { text: "Upcoming", tone: "zinc" },
    Done: { text: "Done", tone: "green" },
};

type Props = {
    reminder: Reminder;
    settings: Required<Settings>;
    /** Show which vehicle it's for, on the all-vehicles list. */
    showVehicle?: boolean;
    onPress: () => void;
    onDone: () => void;
};

/**
 * Builds the "when it's due" line: by date, by odometer, or both.
 * @param reminder The reminder.
 * @param settings The distance unit.
 * @returns The line.
 */
const DueText = (reminder: Reminder, settings: Required<Settings>): string => {
    const parts: string[] = [];
    if (reminder.dueDate)
        parts.push(
            `${FormatShortDate(reminder.dueDate)} (${FormatRelativeDays(reminder.dueDate)})`
        );
    if (reminder.dueOdometer !== null && reminder.dueOdometer !== undefined) {
        const left =
            reminder.vehicleOdometer !== null && reminder.vehicleOdometer !== undefined
                ? reminder.dueOdometer - reminder.vehicleOdometer
                : null;
        const remaining =
            left === null
                ? ""
                : left > 0
                  ? `, ${FormatDistance(left, settings.distanceUnit)} to go`
                  : ", reached";
        const estimate = !reminder.estimatedDate
            ? ""
            : reminder.estimatedDate <= Today()
              ? ", probably due now"
              : `, around ${FormatShortDate(reminder.estimatedDate)}`;
        parts.push(
            `${FormatDistance(reminder.dueOdometer, settings.distanceUnit)}${remaining}${estimate}`
        );
    }
    return parts.join(" or ");
};

/**
 * One reminder: what, when it's due, and a button to mark it done. Tap it to edit.
 */
const ReminderRow = ({ reminder, settings, showVehicle = false, onPress, onDone }: Props) => {
    const state = ReminderStateOf(reminder, settings);
    const repeats = [
        reminder.repeatMonths && `every ${reminder.repeatMonths} mo`,
        reminder.repeatDistance &&
            `every ${FormatDistance(reminder.repeatDistance, settings.distanceUnit)}`,
    ].filter(Boolean);

    return (
        <Card onPress={onPress} label={reminder.title} className="flex-row items-center gap-3">
            <View className="flex-1 gap-1">
                <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="text-base font-semibold">{reminder.title}</Text>
                    <Badge text={looks[state].text} tone={looks[state].tone} />
                </View>
                {showVehicle && (
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {reminder.vehicleName}
                    </Text>
                )}
                <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                    Due {DueText(reminder, settings)}
                </Text>
                {repeats.length > 0 && (
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                        Repeats {repeats.join(" or ")}
                    </Text>
                )}
            </View>
            {state !== "Done" && (
                <Button
                    icon="fa-solid fa-check"
                    text="Done"
                    onClick={onDone}
                    className="bg-green-700 px-4 dark:bg-green-600"
                />
            )}
        </Card>
    );
};

export default ReminderRow;
