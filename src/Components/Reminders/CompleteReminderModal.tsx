import { useState } from "react";
import { View } from "react-native";
import Button from "../Elements/Button";
import DateField from "../Elements/DateField";
import Modal from "../Elements/Modal";
import SuggestField from "../Elements/SuggestField";
import Text from "../Elements/Text";
import TextField from "../Elements/TextField";
import ToggleRow from "../Elements/ToggleRow";
import { useSuggestions } from "../../Hooks/UseSuggestions";
import type { Reminder } from "../../Models/Reminder";
import type { DistanceUnit } from "../../Models/Settings";
import {
    FormatDistance,
    FormatShortDate,
    NumberInput,
    ParseCurrency,
    ParseWholeNumber,
    Today,
} from "../../Lib/Format";
import { Rejected } from "../../Lib/CallDb";
import { Limits } from "../../Lib/Limits";
import { CompleteReminder } from "../../Lib/ReminderRules";
import type { ReminderDone } from "../../Services/ReminderServices";

type Props = {
    reminder: Reminder;
    unit: DistanceUnit;
    onComplete: (reminder: Reminder, done: ReminderDone) => Promise<boolean>;
    onClose: () => void;
};

/**
 * Marks a reminder done: when, at what reading, and whether to log it as maintenance. Shows when
 * the next one will be due if it repeats.
 */
const CompleteReminderModal = ({ reminder, unit, onComplete, onClose }: Props) => {
    const { shops } = useSuggestions();
    const [doneDate, setDoneDate] = useState<string>(Today());
    const [odometer, setOdometer] = useState<string>(NumberInput(reminder.vehicleOdometer));
    const [log, setLog] = useState<boolean>(true);
    const [cost, setCost] = useState<string>("");
    const [shop, setShop] = useState<string>("");
    const [saving, setSaving] = useState<boolean>(false);

    const reading = ParseWholeNumber(odometer);
    const next = CompleteReminder(
        reminder,
        doneDate,
        reading !== null && !Number.isNaN(reading) ? reading : null
    );
    const nextText = next.completedAt
        ? "It won't repeat."
        : [
              next.dueDate && FormatShortDate(next.dueDate),
              next.dueOdometer !== null &&
                  next.dueOdometer !== undefined &&
                  FormatDistance(next.dueOdometer, unit),
          ]
              .filter(Boolean)
              .join(" or ");

    const save = async () => {
        if (reading !== null && Number.isNaN(reading)) {
            Rejected("Enter the odometer as a whole number.");
            return;
        }
        const costCents = ParseCurrency(cost);
        if (
            log &&
            costCents !== null &&
            (Number.isNaN(costCents) || costCents > Limits.costCents)
        ) {
            Rejected("Enter the cost as an amount, like 49.99.");
            return;
        }
        setSaving(true);
        const ok = await onComplete(reminder, {
            doneDate,
            odometer: reading,
            logMaintenance: log,
            costCents,
            shop,
        });
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <Modal
            title={`${reminder.title} done`}
            onClose={onClose}
            footer={
                <>
                    <Button
                        text="Cancel"
                        onClick={onClose}
                        className="bg-zinc-500 dark:bg-zinc-600"
                    />
                    <Button
                        text="Mark done"
                        icon="fa-solid fa-check"
                        onClick={save}
                        loading={saving}
                        className="bg-green-700 dark:bg-green-600"
                    />
                </>
            }
        >
            <View className="gap-3">
                <View className="flex-row gap-3">
                    <DateField
                        label="Done on"
                        value={doneDate}
                        onChange={setDoneDate}
                        maximum={Today()}
                        className="flex-1"
                    />
                    <TextField
                        label={`Odometer (${unit})`}
                        value={odometer}
                        onChange={setOdometer}
                        inputMode="numeric"
                        className="flex-1"
                    />
                </View>
                <ToggleRow label="Add to maintenance history" value={log} onChange={setLog} />
                {log && (
                    <View className="flex-row gap-3">
                        <TextField
                            label="Cost"
                            value={cost}
                            onChange={setCost}
                            inputMode="decimal"
                            placeholder="0.00"
                            className="flex-1"
                        />
                        <SuggestField
                            label="Shop"
                            value={shop}
                            onChange={setShop}
                            suggestions={shops}
                            maxLength={Limits.shop}
                            className="flex-1"
                        />
                    </View>
                )}
                <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                    {next.completedAt ? nextText : `Next due: ${nextText}`}
                </Text>
            </View>
        </Modal>
    );
};

export default CompleteReminderModal;
