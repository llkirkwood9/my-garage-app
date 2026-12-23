import { useState } from "react";
import { View } from "react-native";
import DateField from "../Elements/DateField";
import EntryModal from "../Elements/EntryModal";
import SegmentedControl from "../Elements/SegmentedControl";
import Text from "../Elements/Text";
import TextArea from "../Elements/TextArea";
import TextField from "../Elements/TextField";
import type { DistanceUnit } from "../../Models/Settings";
import type { TireLog, TireLogKind, Wheel, WheelReading } from "../../Models/TireLog";
import { NumberInput, ParseWholeNumber, Today } from "../../Lib/Format";
import { Limits } from "../../Lib/Limits";
import {
    ParseTread,
    PressureUnit,
    TIRE_KINDS,
    TreadInput,
    TreadUnit,
    WHEELS,
} from "../../Lib/TireRules";

type Props = {
    /** The log to edit, or null for a new one. */
    log: TireLog | null;
    odometer?: number | null;
    unit: DistanceUnit;
    onSave: (log: TireLog) => Promise<boolean>;
    onDelete: (log: TireLog) => Promise<boolean>;
    onClose: () => void;
};

type WheelForm = { tread: string; pressure: string };

const KINDS = (Object.keys(TIRE_KINDS) as TireLogKind[]).map((value) => ({
    value,
    label: TIRE_KINDS[value],
}));

/**
 * Turns something about each wheel into something else.
 * @param make Called for each wheel.
 * @returns The results by wheel.
 */
const EachWheel = <T,>(make: (wheel: Wheel) => T): Record<Wheel, T> =>
    Object.fromEntries(WHEELS.map(({ wheel }) => [wheel, make(wheel)])) as Record<Wheel, T>;

/**
 * Adds or edits a tire log: a check, a rotation or new tires, with each wheel's tread and
 * pressure where they are now.
 */
const TireFormModal = ({ log, odometer, unit, onSave, onDelete, onClose }: Props) => {
    const [kind, setKind] = useState<TireLogKind>(log?.kind ?? "Check");
    const [logDate, setLogDate] = useState<string>(log?.logDate ?? Today());
    const [reading, setReading] = useState<string>(NumberInput(log ? log.odometer : odometer));
    const [wheels, setWheels] = useState<Record<Wheel, WheelForm>>(() =>
        EachWheel((wheel) => ({
            tread: TreadInput(log?.wheels?.[wheel].tread),
            pressure: NumberInput(log?.wheels?.[wheel].pressure),
        }))
    );
    const [notes, setNotes] = useState<string>(log?.notes ?? "");

    const setWheel = (wheel: Wheel, changes: Partial<WheelForm>) =>
        setWheels((current) => ({ ...current, [wheel]: { ...current[wheel], ...changes } }));

    return (
        <EntryModal
            title={log ? "Edit tire log" : "Log tires"}
            noun="tire log"
            onSave={() =>
                onSave({
                    id: log?.id,
                    kind,
                    logDate,
                    odometer: ParseWholeNumber(reading),
                    wheels: EachWheel<WheelReading>((wheel) => ({
                        tread: ParseTread(wheels[wheel].tread),
                        pressure: ParseWholeNumber(wheels[wheel].pressure),
                    })),
                    notes,
                })
            }
            onDelete={log ? () => onDelete(log) : undefined}
            onClose={onClose}
        >
            <SegmentedControl label="Kind" value={kind} onChange={setKind} options={KINDS} />
            <View className="flex-row gap-3">
                <DateField
                    label="Date"
                    value={logDate}
                    onChange={setLogDate}
                    maximum={Today()}
                    className="flex-1"
                />
                <TextField
                    label={`Odometer (${unit})`}
                    value={reading}
                    onChange={setReading}
                    inputMode="numeric"
                    className="flex-1"
                />
            </View>
            {WHEELS.map(({ wheel, label }) => (
                <View key={wheel} className="gap-1">
                    <Text className="text-sm font-semibold">{label}</Text>
                    <View className="flex-row gap-3">
                        <TextField
                            label={`Tread (${TreadUnit(unit)})`}
                            value={wheels[wheel].tread}
                            onChange={(tread) => setWheel(wheel, { tread })}
                            inputMode="decimal"
                            className="flex-1"
                        />
                        <TextField
                            label={`Pressure (${PressureUnit(unit)})`}
                            value={wheels[wheel].pressure}
                            onChange={(pressure) => setWheel(wheel, { pressure })}
                            inputMode="numeric"
                            className="flex-1"
                        />
                    </View>
                </View>
            ))}
            <TextArea
                label="Notes"
                value={notes}
                onChange={setNotes}
                maxLength={Limits.notes}
                rows={2}
            />
        </EntryModal>
    );
};

export default TireFormModal;
