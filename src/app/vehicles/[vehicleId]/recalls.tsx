import { useLocalSearchParams } from "expo-router";
import RecallsPage from "../../../Pages/RecallsPage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <RecallsPage vehicleId={RouteId(vehicleId)} />;
}
