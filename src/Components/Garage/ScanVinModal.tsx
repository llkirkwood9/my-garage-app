import { CameraView, useCameraPermissions } from "expo-camera";
import { useEffect, useRef } from "react";
import { Linking, View } from "react-native";
import Button from "../Elements/Button";
import EmptyState from "../Elements/EmptyState";
import Modal from "../Elements/Modal";
import { FindVin } from "../../Lib/Nhtsa";

type Props = {
    onScan: (vin: string) => void;
    onClose: () => void;
};

/**
 * Reads a VIN from the barcode on the door frame, windshield or registration with the camera.
 */
const ScanVinModal = ({ onScan, onClose }: Props) => {
    const [permission, request] = useCameraPermissions();
    const found = useRef<boolean>(false);
    const askable = permission?.status === "undetermined";

    useEffect(() => {
        if (askable) request();
    }, [askable, request]);

    return (
        <Modal title="Scan VIN barcode" onClose={onClose} scroll={false}>
            {permission?.granted ? (
                <View className="flex-1 overflow-hidden rounded-xl bg-black">
                    <CameraView
                        style={{ flex: 1 }}
                        facing="back"
                        barcodeScannerSettings={{
                            barcodeTypes: ["code39", "code128", "datamatrix", "qr"],
                        }}
                        onBarcodeScanned={({ data }) => {
                            const vin = FindVin(data);
                            // The camera keeps reporting the same barcode until the sheet is gone.
                            if (!vin || found.current) return;
                            found.current = true;
                            onScan(vin);
                        }}
                    />
                </View>
            ) : permission?.status === "denied" ? (
                <EmptyState
                    icon="fa-solid fa-camera"
                    message="Camera access is off."
                    action={
                        <Button
                            text="Open Settings"
                            icon="fa-solid fa-gear"
                            onClick={() => Linking.openSettings()}
                        />
                    }
                />
            ) : null}
        </Modal>
    );
};

export default ScanVinModal;
