import { useLocalSearchParams } from "expo-router";
import MaintenancePage from "../../../../Pages/MaintenancePage";
import { RouteId } from "../../../../Lib/Screens";

export default function Screen() {
    const { vehicleId, recordId, item } = useLocalSearchParams<{
        vehicleId: string;
        recordId: string;
        item?: string;
    }>();
    return (
        <MaintenancePage
            key={recordId}
            vehicleId={RouteId(vehicleId)}
            recordId={RouteId(recordId)}
            repairedItemId={RouteId(item)}
        />
    );
}
