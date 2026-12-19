import { useState } from "react";
import { View } from "react-native";
import Button from "../Elements/Button";
import ConfirmationModal from "../Elements/ConfirmationModal";
import DateField from "../Elements/DateField";
import Modal from "../Elements/Modal";
import TextField from "../Elements/TextField";
import ToggleRow from "../Elements/ToggleRow";
import type { FuelLog } from "../../Models/FuelLog";
import type { DistanceUnit } from "../../Models/Settings";
import {
    CurrencyInput,
    NumberInput,
    ParseCurrency,
    ParseWholeNumber,
    Today,
} from "../../Lib/Format";
import { ParseVolume, VolumeInput, VolumeUnit } from "../../Lib/FuelRules";

type Props = {
    /** The fill-up to edit, or null for a new one. */
    log: FuelLog | null;
    unit: DistanceUnit;
    onSave: (log: FuelLog) => Promise<boolean>;
    onDelete: (log: FuelLog) => Promise<boolean>;
    onClose: () => void;
};

/**
 * Adds or edits a fill-up.
 */
const FuelFormModal = ({ log, unit, onSave, onDelete, onClose }: Props) => {
    const [fillDate, setFillDate] = useState<string>(log?.fillDate ?? Today());
    const [odometer, setOdometer] = useState<string>(NumberInput(log?.odometer));
    const [volume, setVolume] = useState<string>(VolumeInput(log?.volumeMilli));
    const [cost, setCost] = useState<string>(CurrencyInput(log?.costCents));
    const [fullTank, setFullTank] = useState<boolean>(log?.fullTank ?? true);
    const [saving, setSaving] = useState<boolean>(false);
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

    const save = async () => {
        setSaving(true);
        const ok = await onSave({
            id: log?.id,
            fillDate,
            odometer: ParseWholeNumber(odometer),
            volumeMilli: ParseVolume(volume),
            costCents: ParseCurrency(cost),
            fullTank,
        });
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <Modal
            title={log ? "Edit fill-up" : "Log fuel"}
            onClose={onClose}
            footer={
                <>
                    {log && (
                        <Button
                            icon="fa-solid fa-trash"
                            title="Delete fill-up"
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
                <View className="flex-row gap-3">
                    <DateField
                        label="Date"
                        value={fillDate}
                        onChange={setFillDate}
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
                <View className="flex-row gap-3">
                    <TextField
                        label={`Fuel (${VolumeUnit(unit)})`}
                        value={volume}
                        onChange={setVolume}
                        inputMode="decimal"
                        className="flex-1"
                    />
                    <TextField
                        label="Total cost"
                        value={cost}
                        onChange={setCost}
                        inputMode="decimal"
                        placeholder="0.00"
                        className="flex-1"
                    />
                </View>
                <ToggleRow label="Filled to the top" value={fullTank} onChange={setFullTank} />
            </View>

            {confirmDelete && log && (
                <ConfirmationModal
                    title="Delete fill-up?"
                    message="It can't be undone."
                    confirmText="Delete"
                    destructive
                    onConfirm={async () => {
                        setConfirmDelete(false);
                        if (await onDelete(log)) onClose();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
        </Modal>
    );
};

export default FuelFormModal;
