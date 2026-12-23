import { useState } from "react";
import { View } from "react-native";
import DateField from "../Elements/DateField";
import EntryModal from "../Elements/EntryModal";
import SelectField from "../Elements/SelectField";
import TextField from "../Elements/TextField";
import type { DistanceUnit } from "../../Models/Settings";
import type { Trip, TripPurpose } from "../../Models/Trip";
import { NumberInput, ParseWholeNumber, Today } from "../../Lib/Format";
import { Limits } from "../../Lib/Limits";
import { TRIP_PURPOSES } from "../../Lib/TripRules";

type Props = {
    /** The trip to edit, or null for a new one. */
    trip: Trip | null;
    odometer?: number | null;
    unit: DistanceUnit;
    onSave: (trip: Trip) => Promise<boolean>;
    onDelete: (trip: Trip) => Promise<boolean>;
    onClose: () => void;
};

/**
 * Adds or edits a trip. A new one starts from the vehicle's odometer.
 */
const TripFormModal = ({ trip, odometer, unit, onSave, onDelete, onClose }: Props) => {
    const [tripDate, setTripDate] = useState<string>(trip?.tripDate ?? Today());
    const [purpose, setPurpose] = useState<TripPurpose>(trip?.purpose ?? "Business");
    const [start, setStart] = useState<string>(NumberInput(trip ? trip.startOdometer : odometer));
    const [end, setEnd] = useState<string>(NumberInput(trip?.endOdometer));
    const [notes, setNotes] = useState<string>(trip?.notes ?? "");

    return (
        <EntryModal
            title={trip ? "Edit trip" : "Log trip"}
            noun="trip"
            onSave={() =>
                onSave({
                    id: trip?.id,
                    tripDate,
                    purpose,
                    startOdometer: ParseWholeNumber(start),
                    endOdometer: ParseWholeNumber(end),
                    notes,
                })
            }
            onDelete={trip ? () => onDelete(trip) : undefined}
            onClose={onClose}
        >
            <View className="flex-row gap-3">
                <DateField
                    label="Date"
                    value={tripDate}
                    onChange={setTripDate}
                    maximum={Today()}
                    className="flex-1"
                />
                <SelectField
                    label="Purpose"
                    value={purpose}
                    options={TRIP_PURPOSES.map((value) => ({ value, label: value }))}
                    onChange={setPurpose}
                    className="flex-1"
                />
            </View>
            <View className="flex-row gap-3">
                <TextField
                    label={`Start (${unit})`}
                    value={start}
                    onChange={setStart}
                    inputMode="numeric"
                    className="flex-1"
                />
                <TextField
                    label={`End (${unit})`}
                    value={end}
                    onChange={setEnd}
                    inputMode="numeric"
                    className="flex-1"
                />
            </View>
            <TextField label="Notes" value={notes} onChange={setNotes} maxLength={Limits.notes} />
        </EntryModal>
    );
};

export default TripFormModal;
