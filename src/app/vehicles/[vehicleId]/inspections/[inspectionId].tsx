import { useLocalSearchParams } from "expo-router";
import InspectionPage from "../../../../Pages/InspectionPage";
import { RouteId } from "../../../../Lib/Screens";

export default function Screen() {
    const { vehicleId, inspectionId } = useLocalSearchParams<{
        vehicleId: string;
        inspectionId: string;
    }>();
    return (
        <InspectionPage
            key={inspectionId}
            vehicleId={RouteId(vehicleId)}
            inspectionId={RouteId(inspectionId)}
        />
    );
}
