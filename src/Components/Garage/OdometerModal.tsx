import { useState } from "react";
import Button from "../Elements/Button";
import Modal from "../Elements/Modal";
import Text from "../Elements/Text";
import TextField from "../Elements/TextField";
import type { DistanceUnit } from "../../Models/Settings";
import { FormatDistance, ParseWholeNumber } from "../../Lib/Format";
import { Rejected } from "../../Lib/CallDb";

type Props = {
    current: number | null | undefined;
    unit: DistanceUnit;
    onSave: (reading: number) => Promise<boolean>;
    onClose: () => void;
};

/**
 * Logs a new odometer reading - the quick way to keep mileage reminders up to date.
 */
const OdometerModal = ({ current, unit, onSave, onClose }: Props) => {
    const [reading, setReading] = useState<string>("");
    const [saving, setSaving] = useState<boolean>(false);

    const save = async () => {
        const value = ParseWholeNumber(reading);
        if (value === null || Number.isNaN(value)) {
            Rejected("Enter the reading as a whole number.");
            return;
        }
        setSaving(true);
        const ok = await onSave(value);
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <Modal
            title="Update odometer"
            onClose={onClose}
            footer={
                <>
                    <Button
                        text="Cancel"
                        onClick={onClose}
                        className="bg-zinc-500 dark:bg-zinc-600"
                    />
                    <Button text="Save" icon="fa-solid fa-check" onClick={save} loading={saving} />
                </>
            }
        >
            <Text className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">
                {current !== null && current !== undefined
                    ? `Last reading: ${FormatDistance(current, unit)}`
                    : "No reading logged yet."}
            </Text>
            <TextField
                label={`Odometer (${unit})`}
                value={reading}
                onChange={setReading}
                inputMode="numeric"
                autoFocus
                onSubmit={save}
            />
        </Modal>
    );
};

export default OdometerModal;
