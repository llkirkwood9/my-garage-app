import { useLocalSearchParams } from "expo-router";
import FuelPage from "../../../Pages/FuelPage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <FuelPage vehicleId={RouteId(vehicleId)} />;
}
