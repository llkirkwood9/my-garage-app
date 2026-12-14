import { useLocalSearchParams } from "expo-router";
import MaintenancePage from "../../../../Pages/MaintenancePage";
import { RouteId } from "../../../../Lib/Screens";

export default function Screen() {
    const { vehicleId, recordId } = useLocalSearchParams<{ vehicleId: string; recordId: string }>();
    return (
        <MaintenancePage
            key={recordId}
            vehicleId={RouteId(vehicleId)}
            recordId={RouteId(recordId)}
        />
    );
}
