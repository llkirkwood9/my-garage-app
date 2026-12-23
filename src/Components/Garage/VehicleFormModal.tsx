import { Image } from "expo-image";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import ScanVinModal from "./ScanVinModal";
import Button from "../Elements/Button";
import ConfirmationModal from "../Elements/ConfirmationModal";
import Icon from "../Elements/Icon";
import Modal from "../Elements/Modal";
import Text from "../Elements/Text";
import TextArea from "../Elements/TextArea";
import TextField from "../Elements/TextField";
import type { Vehicle } from "../../Models/Vehicle";
import { NumberInput, ParseWholeNumber } from "../../Lib/Format";
import { Limits } from "../../Lib/Limits";
import { DecodeVin, LookupProblem } from "../../Lib/Nhtsa";
import { AddPhotos, PhotoUri } from "../../Lib/Photos";
import type { PhotoSource } from "../../Lib/Photos";
import { Toast } from "../../Lib/Toast";
import { VehicleName } from "../../Lib/VehicleRules";

type Props = {
    /** The vehicle to edit; leave out to add one. */
    vehicle?: Vehicle | null;
    onSave: (vehicle: Vehicle) => Promise<unknown>;
    onDelete?: () => Promise<unknown>;
    /** Opens the archive screen; left out for a vehicle already archived. */
    onArchive?: () => void;
    onClose: () => void;
};

/**
 * Adds or edits a vehicle: its name, year, make and model, identifiers, odometer and photo.
 * Deleting is here too, behind a typed confirmation, since it takes the whole history with it.
 */
const VehicleFormModal = ({ vehicle, onSave, onDelete, onArchive, onClose }: Props) => {
    const [name, setName] = useState<string>(vehicle?.name ?? "");
    const [year, setYear] = useState<string>(NumberInput(vehicle?.year));
    const [make, setMake] = useState<string>(vehicle?.make ?? "");
    const [model, setModel] = useState<string>(vehicle?.model ?? "");
    const [trim, setTrim] = useState<string>(vehicle?.trim ?? "");
    const [vin, setVin] = useState<string>(vehicle?.vin ?? "");
    const [plate, setPlate] = useState<string>(vehicle?.licensePlate ?? "");
    const [odometer, setOdometer] = useState<string>(NumberInput(vehicle?.odometer));
    const [notes, setNotes] = useState<string>(vehicle?.notes ?? "");
    const [photo, setPhoto] = useState<string | null>(vehicle?.photoFileName ?? null);
    const [saving, setSaving] = useState<boolean>(false);
    const [confirmDelete, setConfirmDelete] = useState<boolean>(false);

    const [scanning, setScanning] = useState<boolean>(false);
    const [lookingUp, setLookingUp] = useState<boolean>(false);

    const lookUp = async () => {
        setLookingUp(true);
        try {
            const found = await DecodeVin(vin);
            if (found.year) setYear(NumberInput(found.year));
            if (found.make) setMake(found.make.slice(0, Limits.make));
            if (found.model) setModel(found.model.slice(0, Limits.model));
            if (found.trim) setTrim(found.trim.slice(0, Limits.trim));
        } catch (error) {
            Toast.Error(error instanceof LookupProblem ? error.message : "The lookup failed.");
        }
        setLookingUp(false);
    };

    const pickPhoto = async (source: PhotoSource) => {
        const [name] = await AddPhotos(source, 1);
        if (name) setPhoto(name);
    };

    const save = async () => {
        setSaving(true);
        const ok = await onSave({
            ...vehicle,
            name,
            year: ParseWholeNumber(year),
            make,
            model,
            trim,
            vin,
            licensePlate: plate,
            odometer: ParseWholeNumber(odometer),
            notes,
            photoFileName: photo,
        });
        setSaving(false);
        if (ok) onClose();
    };

    return (
        <Modal
            title={vehicle ? `Edit ${VehicleName(vehicle)}` : "Add vehicle"}
            onClose={onClose}
            footer={
                <>
                    {vehicle && onDelete && (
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
                <View className="flex-row items-center gap-3">
                    <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-700">
                        {photo ? (
                            <Image
                                source={{ uri: PhotoUri(photo) }}
                                style={{ width: 80, height: 80 }}
                                contentFit="cover"
                            />
                        ) : (
                            <Icon icon="fa-solid fa-car-side" className="text-3xl text-zinc-400" />
                        )}
                    </View>
                    <View className="flex-1 flex-row flex-wrap gap-2">
                        <PhotoButton
                            icon="fa-solid fa-camera"
                            text="Camera"
                            onPress={() => pickPhoto("camera")}
                        />
                        <PhotoButton
                            icon="fa-solid fa-images"
                            text="Library"
                            onPress={() => pickPhoto("library")}
                        />
                        {photo && (
                            <PhotoButton
                                icon="fa-solid fa-xmark"
                                text="Remove"
                                onPress={() => setPhoto(null)}
                            />
                        )}
                    </View>
                </View>
                <TextField
                    label="Name (optional)"
                    value={name}
                    onChange={setName}
                    placeholder="Daily driver"
                    maxLength={Limits.name}
                />
                <View className="flex-row gap-3">
                    <TextField
                        label="Year"
                        value={year}
                        onChange={setYear}
                        inputMode="numeric"
                        maxLength={4}
                        className="w-24"
                    />
                    <TextField
                        label="Make"
                        value={make}
                        onChange={setMake}
                        placeholder="Toyota"
                        maxLength={Limits.make}
                        autoCapitalize="words"
                        className="flex-1"
                    />
                </View>
                <View className="flex-row gap-3">
                    <TextField
                        label="Model"
                        value={model}
                        onChange={setModel}
                        placeholder="Tacoma"
                        maxLength={Limits.model}
                        autoCapitalize="words"
                        className="flex-1"
                    />
                    <TextField
                        label="Trim"
                        value={trim}
                        onChange={setTrim}
                        placeholder="TRD"
                        maxLength={Limits.trim}
                        className="flex-1"
                    />
                </View>
                <TextField
                    label="VIN"
                    value={vin}
                    onChange={setVin}
                    maxLength={Limits.vin}
                    autoCapitalize="characters"
                />
                <View className="flex-row gap-2">
                    {Platform.OS !== "web" && (
                        <Button
                            text="Scan"
                            title="Scan VIN"
                            icon="fa-solid fa-barcode"
                            onClick={() => setScanning(true)}
                            className="flex-1 bg-zinc-600 dark:bg-zinc-600"
                        />
                    )}
                    <Button
                        text="Look up"
                        title="Look up VIN"
                        icon="fa-solid fa-magnifying-glass"
                        onClick={lookUp}
                        loading={lookingUp}
                        disabled={vin.trim().length === 0}
                        className="flex-1 bg-zinc-600 dark:bg-zinc-600"
                    />
                </View>
                <View className="flex-row gap-3">
                    <TextField
                        label="License plate"
                        value={plate}
                        onChange={setPlate}
                        maxLength={Limits.licensePlate}
                        autoCapitalize="characters"
                        className="flex-1"
                    />
                    <TextField
                        label="Odometer"
                        value={odometer}
                        onChange={setOdometer}
                        inputMode="numeric"
                        className="flex-1"
                    />
                </View>
                <TextArea
                    label="Notes"
                    value={notes}
                    onChange={setNotes}
                    maxLength={Limits.notes}
                    rows={3}
                />
                {onArchive && (
                    <Button
                        text="Archive"
                        icon="fa-solid fa-box-archive"
                        onClick={onArchive}
                        className="bg-zinc-600 dark:bg-zinc-600"
                    />
                )}
            </View>

            {scanning && (
                <ScanVinModal
                    onScan={(scanned) => {
                        setVin(scanned);
                        setScanning(false);
                    }}
                    onClose={() => setScanning(false)}
                />
            )}
            {confirmDelete && onDelete && (
                <ConfirmationModal
                    title="Delete vehicle?"
                    message={`This deletes ${VehicleName(vehicle)} with all of its records, documents and photos. It can't be undone.`}
                    confirmText="Delete"
                    destructive
                    confirmWord="DELETE"
                    onConfirm={async () => {
                        setConfirmDelete(false);
                        await onDelete();
                    }}
                    onCancel={() => setConfirmDelete(false)}
                />
            )}
        </Modal>
    );
};

type PhotoButtonProps = {
    icon: string;
    text: string;
    onPress: () => void;
};

/** A small outlined button for the vehicle photo. */
const PhotoButton = ({ icon, text, onPress }: PhotoButtonProps) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${text} photo`}
        className="min-h-[44px] flex-row items-center gap-2 rounded-xl border border-zinc-300 px-3 active:bg-zinc-100 dark:border-zinc-600 dark:active:bg-zinc-700"
    >
        <Icon icon={icon} className="text-green-700 dark:text-green-400" />
        <Text className="text-sm font-semibold">{text}</Text>
    </Pressable>
);

export default VehicleFormModal;
