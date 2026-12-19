import { useLocalSearchParams } from "expo-router";
import CostsPage from "../../../Pages/CostsPage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <CostsPage vehicleId={RouteId(vehicleId)} />;
}
