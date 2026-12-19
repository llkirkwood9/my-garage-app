import { useLocalSearchParams } from "expo-router";
import SchedulePage from "../../../Pages/SchedulePage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <SchedulePage vehicleId={RouteId(vehicleId)} />;
}
