import { useLocalSearchParams } from "expo-router";
import VehiclePage from "../../../Pages/VehiclePage";
import { RouteId } from "../../../Lib/Screens";

export default function Screen() {
    const { vehicleId, done, odometer } = useLocalSearchParams<{
        vehicleId: string;
        done?: string;
        odometer?: string;
    }>();
    return (
        <VehiclePage
            vehicleId={RouteId(vehicleId)}
            doneReminderId={RouteId(done)}
            askOdometer={Boolean(odometer)}
        />
    );
}
