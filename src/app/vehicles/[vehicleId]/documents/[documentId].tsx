import { useLocalSearchParams } from "expo-router";
import DocumentPage from "../../../../Pages/DocumentPage";
import { RouteId } from "../../../../Lib/Screens";

export default function Screen() {
    const { vehicleId, documentId } = useLocalSearchParams<{
        vehicleId: string;
        documentId: string;
    }>();
    return (
        <DocumentPage
            key={documentId}
            vehicleId={RouteId(vehicleId)}
            documentId={RouteId(documentId)}
        />
    );
}
