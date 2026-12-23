import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import Text from "../Components/Elements/Text";
import TripFormModal from "../Components/Trips/TripFormModal";
import { useVehicleLog } from "../Hooks/useVehicleLog";
import type { Trip } from "../Models/Trip";
import { PeriodStart } from "../Lib/CostRules";
import type { CostPeriod } from "../Lib/CostRules";
import { FormatDistance, FormatShortDate } from "../Lib/Format";
import { Screens } from "../Lib/Screens";
import { DistanceByPurpose, TripDistance } from "../Lib/TripRules";
import { VehicleName } from "../Lib/VehicleRules";
import { DeleteTrip, GetTrips, SaveTrip } from "../Services/TripServices";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

const SERVICES = { get: GetTrips, save: SaveTrip, remove: DeleteTrip, noun: "Trip" };

/**
 * A vehicle's trips, and how far was driven for each purpose.
 */
const TripsPage = ({ vehicleId }: Props) => {
    const { vehicle, entries, loading, notFound, unit, saveEntry, deleteEntry } =
        useVehicleLog<Trip>(vehicleId, SERVICES);
    const [period, setPeriod] = useState<CostPeriod>("year");
    const [form, setForm] = useState<Trip | "new" | null>(null);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const trips = entries.filter((trip) => trip.tripDate! >= PeriodStart(period));

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.trips.title }} />
            {loading ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
                    <SegmentedControl<CostPeriod>
                        label="Period"
                        value={period}
                        onChange={setPeriod}
                        options={[
                            { value: "year", label: "This year" },
                            { value: "12months", label: "12 months" },
                            { value: "all", label: "All time" },
                        ]}
                    />
                    <SectionHeader
                        title={VehicleName(vehicle)}
                        actions={
                            <Button
                                text="Log"
                                icon="fa-solid fa-plus"
                                onClick={() => setForm("new")}
                            />
                        }
                    />
                    {trips.length === 0 ? (
                        <EmptyState icon="fa-solid fa-route" message="No trips." />
                    ) : (
                        <>
                            <Card className="gap-3">
                                {DistanceByPurpose(trips).map(({ purpose, distance }) => (
                                    <View key={purpose} className="flex-row justify-between gap-3">
                                        <Text className="flex-1 text-base">{purpose}</Text>
                                        <Text className="text-base font-semibold tabular-nums">
                                            {FormatDistance(distance, unit)}
                                        </Text>
                                    </View>
                                ))}
                            </Card>
                            <View className="gap-3">
                                {trips.map((trip) => (
                                    <Card
                                        key={trip.id}
                                        onPress={() => setForm(trip)}
                                        label={`${trip.purpose} trip ${FormatShortDate(trip.tripDate)}`}
                                        className="flex-row items-center gap-3"
                                    >
                                        <View className="flex-1 gap-0.5">
                                            <Text className="text-base font-semibold">
                                                {trip.purpose}
                                            </Text>
                                            <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                                                {FormatShortDate(trip.tripDate)}
                                            </Text>
                                            {trip.notes ? (
                                                <Text
                                                    className="text-xs text-zinc-500 dark:text-zinc-400"
                                                    numberOfLines={1}
                                                >
                                                    {trip.notes}
                                                </Text>
                                            ) : null}
                                        </View>
                                        <Text className="text-base font-semibold tabular-nums">
                                            {FormatDistance(TripDistance(trip), unit)}
                                        </Text>
                                    </Card>
                                ))}
                            </View>
                        </>
                    )}
                </>
            )}
            {form && !loading && (
                <TripFormModal
                    trip={form === "new" ? null : form}
                    odometer={vehicle?.odometer}
                    unit={unit}
                    onSave={saveEntry}
                    onDelete={deleteEntry}
                    onClose={() => setForm(null)}
                />
            )}
        </Page>
    );
};

export default TripsPage;
