import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import Text from "../Components/Elements/Text";
import { useVehicleCosts } from "../Hooks/useVehicleCosts";
import { CostsByCategory, PeriodStart } from "../Lib/CostRules";
import type { CostPeriod } from "../Lib/CostRules";
import { FormatCurrency } from "../Lib/Format";
import { TotalCost } from "../Lib/MaintenanceRules";
import { Screens } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

/**
 * What a vehicle has cost, by category, over a year or all time.
 */
const CostsPage = ({ vehicleId }: Props) => {
    const { vehicle, fuel, records, loading, notFound } = useVehicleCosts(vehicleId);
    const [period, setPeriod] = useState<CostPeriod>("all");

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const costs = CostsByCategory(records, fuel, PeriodStart(period));

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.costs.title }} />
            {loading ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
                    <SegmentedControl<CostPeriod>
                        label="Period"
                        value={period}
                        onChange={setPeriod}
                        options={[
                            { value: "all", label: "All time" },
                            { value: "12months", label: "12 months" },
                            { value: "year", label: "This year" },
                        ]}
                    />
                    <SectionHeader
                        title={VehicleName(vehicle)}
                        actions={
                            <Text className="text-xl font-bold tabular-nums">
                                {FormatCurrency(TotalCost(costs))}
                            </Text>
                        }
                    />
                    {costs.length === 0 ? (
                        <EmptyState icon="fa-solid fa-chart-simple" message="No costs." />
                    ) : (
                        <Card className="gap-3">
                            {costs.map(({ category, costCents }) => (
                                <View key={category} className="flex-row justify-between gap-3">
                                    <Text className="flex-1 text-base">{category}</Text>
                                    <Text className="text-base font-semibold tabular-nums">
                                        {FormatCurrency(costCents)}
                                    </Text>
                                </View>
                            ))}
                        </Card>
                    )}
                </>
            )}
        </Page>
    );
};

export default CostsPage;
