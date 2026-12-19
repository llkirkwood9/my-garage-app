import { useLocalSearchParams } from "expo-router";
import SpecsPage from "../../../Pages/SpecsPage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <SpecsPage vehicleId={RouteId(vehicleId)} />;
}
