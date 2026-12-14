import { useLocalSearchParams } from "expo-router";
import VehiclePage from "../../../Pages/VehiclePage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <VehiclePage vehicleId={RouteId(vehicleId)} />;
}
