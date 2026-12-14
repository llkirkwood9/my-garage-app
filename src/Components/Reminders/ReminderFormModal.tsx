import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Button from "../Elements/Button";
import ConfirmationModal from "../Elements/ConfirmationModal";
import DateField from "../Elements/DateField";
import Modal from "../Elements/Modal";
import SelectField from "../Elements/SelectField";
import Text from "../Elements/Text";
import TextArea from "../Elements/TextArea";
import TextField from "../Elements/TextField";
import ToggleRow from "../Elements/ToggleRow";
import type { Reminder } from "../../Models/Reminder";
import type { DistanceUnit } from "../../Models/Settings";
import type { Vehicle } from "../../Models/Vehicle";
import { AddMonths, NumberInput, ParseWholeNumber, Today } from "../../Lib/Format";
import { Limits } from "../../Lib/Limits";
import { REMINDER_PRESETS } from "../../Lib/ReminderRules";
import { VehicleName } from "../../Lib/VehicleRules";

type Props = {
    /** The reminder to edit; leave out to add one. */
    reminder?: Reminder | null;
    /** The vehicles it can be for; with one, the vehicle isn't asked. */
    vehicles: Vehicle[];
    unit: DistanceUnit;
    onSave: (reminder: Reminder) => Promise<boolean>;
    onDelete?: (reminder: Reminder) => Promise<boolean>;
    onClose: () => void;
};

/**
 * Adds or edits a reminder: due by date, by odometer, or whichever comes first, optionally
 * repeating. A new one can start from a common service, which fills in sensible intervals.
 */
const ReminderFormModal = ({ reminder, vehicles, unit, onSave, onDelete, onClose }: Props) => {
    const [vehicleId, setVehicleId] = useState<number | null>(
        reminder?.vehicleId ?? vehicles[0]?.id ?? null
    );
    const [title, setTitle] = useState<string>(reminder?.title ?? "");
    const [byDate, setByDate] = useState<boolean>(reminder ? Boolean(reminder.dueDate) : true);
    const [dueDate, setDueDate] = useState<string>(reminder?.dueDate ?? AddMonths(Today(), 6));
    const [dueOdometer, setDueOdometer] = useState<string>(NumberInput(reminder?.dueOdometer));
    const [repeatMonths, setRepeatMonths] = useState<string>(NumberInput(reminder?.repeatMonths));
    const [repeatDistance, setRepeatDistance] = useState<string>(
        NumberInput(reminder?.repeatDistance)
    );
    const [notes, setNotes] = useState<string>(reminder?.notes ?? "");
    const [saving, setSaving] = useState<boolean>(false);
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

    const vehicle = vehicles.find((v) => v.id === vehicleId);

    /**
     * Fills the form from a common service, counting from today and the current odometer.
     * @param preset The service.
     */
    const applyPreset = (preset: (typeof REMINDER_PRESETS)[number]) => {
        setTitle(preset.title);
        setByDate(Boolean(preset.months));
        if (preset.months) setDueDate(AddMonths(Today(), preset.months));
        setRepeatMonths(NumberInput(preset.months));
        setRepeatDistance(NumberInput(preset.distance));
        const odometer = vehicle?.odometer;
        setDueOdometer(
            preset.distance && odometer !== null && odometer !== undefined
                ? String(odometer + preset.distance)
                : ""
        );
    };

    const save = async () => {
        setSaving(true);
        const ok = await onSave({
            ...reminder,
            vehicleId: vehicleId ?? undefined,
            title,
            dueDate: byDate ? dueDate : null,
            dueOdometer: ParseWholeNumber(dueOdometer),
            repeatMonths: ParseWholeNumber(repeatMonths),
            repeatDistance: ParseWholeNumber(repeatDistance),
            notes,
        });
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <Modal
            title={reminder ? "Edit reminder" : "New reminder"}
            onClose={onClose}
            footer={
                <>
                    {reminder && onDelete && (
                        <Button
                            text="Delete"
                            icon="fa-solid fa-trash"
                            onClick={() => setConfirmDelete(true)}
                            className="mr-auto bg-red-700 dark:bg-red-600"
                        />
                    )}
                    <Button
                        text="Cancel"
                        onClick={onClose}
                        className="bg-zinc-500 dark:bg-zinc-600"
                    />
                    <Button text="Save" icon="fa-solid fa-check" onClick={save} loading={saving} />
                </>
            }
        >
            <View className="gap-3">
                {!reminder && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerClassName="gap-2"
                    >
                        {REMINDER_PRESETS.map((preset) => (
                            <Pressable
                                key={preset.title}
                                onPress={() => applyPreset(preset)}
                                accessibilityRole="button"
                                accessibilityLabel={`Start from ${preset.title}`}
                                className="min-h-[40px] justify-center rounded-full border border-green-600 px-3 active:bg-green-50 dark:border-green-500 dark:active:bg-green-950"
                            >
                                <Text className="text-sm font-semibold text-green-700 dark:text-green-300">
                                    {preset.title}
                                </Text>
                            </Pressable>
                        ))}
                    </ScrollView>
                )}

                {vehicles.length > 1 && (
                    <SelectField
                        label="Vehicle"
                        value={vehicleId}
                        options={vehicles.map((v) => ({
                            value: v.id ?? null,
                            label: VehicleName(v),
                        }))}
                        onChange={setVehicleId}
                    />
                )}
                <TextField
                    label="Reminder"
                    value={title}
                    onChange={setTitle}
                    placeholder="Oil change"
                    maxLength={Limits.title}
                />

                <ToggleRow label="Due by date" value={byDate} onChange={setByDate} />
                {byDate && <DateField label="Due date" value={dueDate} onChange={setDueDate} />}
                <TextField
                    label={`Due at odometer (${unit}, optional)`}
                    value={dueOdometer}
                    onChange={setDueOdometer}
                    inputMode="numeric"
                    placeholder={
                        vehicle?.odometer
                            ? `Now ${vehicle.odometer.toLocaleString("en-US")}`
                            : undefined
                    }
                />
                <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                    With both, it&apos;s due at whichever comes first.
                </Text>

                <View className="flex-row gap-3">
                    <TextField
                        label="Repeat every (months)"
                        value={repeatMonths}
                        onChange={setRepeatMonths}
                        inputMode="numeric"
                        className="flex-1"
                    />
                    <TextField
                        label={`Repeat every (${unit})`}
                        value={repeatDistance}
                        onChange={setRepeatDistance}
                        inputMode="numeric"
                        className="flex-1"
                    />
                </View>
                <TextArea
                    label="Notes"
                    value={notes}
                    onChange={setNotes}
                    maxLength={Limits.notes}
                    placeholder="Oil type, part numbers..."
                />
            </View>

            {confirmDelete && reminder && onDelete && (
                <ConfirmationModal
                    title="Delete reminder?"
                    message={`"${reminder.title}" and its notifications will be removed.`}
                    confirmText="Delete"
                    destructive
                    onConfirm={async () => {
                        setConfirmDelete(false);
                        if (await onDelete(reminder)) onClose();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
        </Modal>
    );
};

export default ReminderFormModal;
