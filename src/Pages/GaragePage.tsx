import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import VehicleCard from "../Components/Garage/VehicleCard";
import VehicleFormModal from "../Components/Garage/VehicleFormModal";
import Button from "../Components/Elements/Button";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import PageHeader from "../Components/Elements/PageHeader";
import { useGarage } from "../Hooks/useGarage";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import { AsHref, Links, Screens } from "../Lib/Screens";

/**
 * The home tab: every vehicle, with badges for what needs attention, then any archived ones.
 */
const GaragePage = () => {
    const { vehicles, archived, loading, refreshing, load, refresh, addVehicle, settings } =
        useGarage();
    const [showArchived, setShowArchived] = useState<boolean>(false);
    const [adding, setAdding] = useState<boolean>(false);
    useRefreshOnFocus(load);

    return (
        <Page onRefresh={refresh} refreshing={refreshing}>
            <PageHeader
                title={Screens.garage.title}
                subtitle={
                    vehicles.length
                        ? `${vehicles.length} vehicle${vehicles.length === 1 ? "" : "s"}`
                        : undefined
                }
                actions={
                    <View className="flex-row gap-2">
                        <Button
                            icon="fa-solid fa-magnifying-glass"
                            title="Search"
                            onClick={() => router.push(AsHref(Links.search))}
                            className="bg-zinc-600 px-4 dark:bg-zinc-600"
                        />
                        <Button
                            text="Add"
                            icon="fa-solid fa-plus"
                            onClick={() => setAdding(true)}
                        />
                    </View>
                }
            />

            {loading ? (
                <ListSkeleton rows={3} />
            ) : vehicles.length === 0 ? (
                <EmptyState
                    icon="fa-solid fa-warehouse"
                    message="No vehicles."
                    action={
                        <Button
                            text="Add vehicle"
                            icon="fa-solid fa-plus"
                            onClick={() => setAdding(true)}
                        />
                    }
                />
            ) : (
                <View className="gap-3">
                    {vehicles.map((vehicle) => (
                        <VehicleCard
                            key={vehicle.id}
                            vehicle={vehicle}
                            unit={settings.distanceUnit}
                            onPress={() => router.push(AsHref(Links.vehicle(vehicle.id!)))}
                        />
                    ))}
                </View>
            )}

            {!loading && archived.length > 0 && (
                <View className="gap-3">
                    <Button
                        text={`Archived (${archived.length})`}
                        icon={showArchived ? "fa-solid fa-chevron-up" : "fa-solid fa-chevron-down"}
                        onClick={() => setShowArchived(!showArchived)}
                        className="self-start bg-zinc-600 dark:bg-zinc-600"
                    />
                    {showArchived &&
                        archived.map((vehicle) => (
                            <VehicleCard
                                key={vehicle.id}
                                vehicle={vehicle}
                                unit={settings.distanceUnit}
                                onPress={() => router.push(AsHref(Links.vehicle(vehicle.id!)))}
                            />
                        ))}
                </View>
            )}

            {adding && (
                <VehicleFormModal
                    onSave={async (vehicle) => {
                        const saved = await addVehicle(vehicle);
                        if (saved) {
                            router.push(AsHref(Links.vehicle(saved.id!)));
                            router.push(AsHref(Links.schedule(saved.id!)));
                        }
                        return saved;
                    }}
                    onClose={() => setAdding(false)}
                />
            )}
        </Page>
    );
};

export default GaragePage;
