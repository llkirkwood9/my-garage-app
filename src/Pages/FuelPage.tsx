import { Stack } from "expo-router";
import { useState } from "react";
import FuelFormModal from "../Components/Fuel/FuelFormModal";
import FuelRow from "../Components/Fuel/FuelRow";
import Button from "../Components/Elements/Button";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import { useVehicleCosts } from "../Hooks/useVehicleCosts";
import type { FuelLog } from "../Models/FuelLog";
import { AverageEconomy, FormatEconomy, WithEconomy } from "../Lib/FuelRules";
import { Screens } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
    /** Starts with a new fill-up open. */
    openForm?: boolean;
};

/**
 * A vehicle's fill-ups, with the economy between full tanks.
 */
const FuelPage = ({ vehicleId, openForm = false }: Props) => {
    const { vehicle, fuel, loading, notFound, unit, saveFuel, deleteFuel } =
        useVehicleCosts(vehicleId);
    const [form, setForm] = useState<FuelLog | "new" | null>(openForm ? "new" : null);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.fuel.title }} />
            {loading ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
                    <SectionHeader
                        title={VehicleName(vehicle)}
                        detail={FormatEconomy(AverageEconomy(fuel), unit)}
                        actions={
                            <Button
                                text="Log"
                                icon="fa-solid fa-plus"
                                onClick={() => setForm("new")}
                            />
                        }
                    />
                    {fuel.length === 0 ? (
                        <EmptyState icon="fa-solid fa-gas-pump" message="No fuel logged." />
                    ) : (
                        WithEconomy(fuel).map((log) => (
                            <FuelRow
                                key={log.id}
                                log={log}
                                unit={unit}
                                onPress={() => setForm(log)}
                            />
                        ))
                    )}
                </>
            )}

            {form && !loading && (
                <FuelFormModal
                    log={form === "new" ? null : form}
                    unit={unit}
                    onSave={saveFuel}
                    onDelete={deleteFuel}
                    onClose={() => setForm(null)}
                />
            )}
        </Page>
    );
};

export default FuelPage;
