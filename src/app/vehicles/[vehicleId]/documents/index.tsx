import { useLocalSearchParams } from "expo-router";
import DocumentsPage from "../../../../Pages/DocumentsPage";
import { RouteId } from "../../../../Lib/Screens";

export default function Screen() {
    const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
    return <DocumentsPage vehicleId={RouteId(vehicleId)} />;
}
