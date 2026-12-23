import { useLocalSearchParams } from "expo-router";
import ArchivePage from "../../../Pages/ArchivePage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <ArchivePage vehicleId={RouteId(vehicleId)} />;
}
