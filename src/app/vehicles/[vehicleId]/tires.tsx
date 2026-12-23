import { useLocalSearchParams } from "expo-router";
import TiresPage from "../../../Pages/TiresPage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <TiresPage vehicleId={RouteId(vehicleId)} />;
}
