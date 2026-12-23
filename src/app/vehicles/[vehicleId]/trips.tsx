import { useLocalSearchParams } from "expo-router";
import TripsPage from "../../../Pages/TripsPage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <TripsPage vehicleId={RouteId(vehicleId)} />;
}
