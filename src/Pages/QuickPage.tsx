import { Redirect, Stack, router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import VehicleCard from "../Components/Garage/VehicleCard";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import { useSettings } from "../Context/SettingsContext";
import type { Vehicle } from "../Models/Vehicle";
import { AsHref, Links, NEW_ID } from "../Lib/Screens";
import type { QuickAction } from "../Lib/Screens";
import { GetVehicles } from "../Services/VehicleServices";

type Props = {
    action: string;
};

const ACTIONS: Record<QuickAction, { title: string; link: (vehicleId: number) => string }> = {
    fuel: { title: "Log fuel", link: Links.logFuel },
    maintenance: { title: "Log maintenance", link: (id) => Links.maintenance(id, NEW_ID) },
    odometer: { title: "Update odometer", link: Links.updateOdometer },
};

/**
 * Where the app icon's shortcuts land: asks which vehicle, or with one goes straight on.
 */
const QuickPage = ({ action }: Props) => {
    const { distanceUnit } = useSettings();
    const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);

    useEffect(() => {
        GetVehicles().then(setVehicles);
    }, []);

    const target = ACTIONS[action as QuickAction];
    if (!target || vehicles?.length === 0) return <Redirect href={AsHref(Links.garage)} />;
    if (vehicles?.length === 1) return <Redirect href={AsHref(target.link(vehicles[0].id!))} />;

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: target.title }} />
            {!vehicles ? (
                <ListSkeleton rows={3} />
            ) : (
                <View className="gap-3">
                    {vehicles.map((vehicle) => (
                        <VehicleCard
                            key={vehicle.id}
                            vehicle={vehicle}
                            unit={distanceUnit}
                            onPress={() => router.replace(AsHref(target.link(vehicle.id!)))}
                        />
                    ))}
                </View>
            )}
        </Page>
    );
};

export default QuickPage;
