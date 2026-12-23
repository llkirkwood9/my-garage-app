import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import ExpenseFormModal from "../Components/Costs/ExpenseFormModal";
import ExpenseRow from "../Components/Costs/ExpenseRow";
import MonthChart from "../Components/Costs/MonthChart";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import Text from "../Components/Elements/Text";
import { useVehicleCosts } from "../Hooks/useVehicleCosts";
import type { Expense } from "../Models/Expense";
import {
    AllCosts,
    CostPerDistance,
    CostsByCategory,
    CostsByMonth,
    CostsUntil,
    PeriodStart,
} from "../Lib/CostRules";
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
 * What a vehicle has cost, by month and category, over a year or all time, and its expenses other
 * than fuel and maintenance.
 */
const CostsPage = ({ vehicleId }: Props) => {
    const {
        vehicle,
        fuel,
        records,
        expenses,
        readings,
        loading,
        notFound,
        unit,
        saveExpense,
        deleteExpense,
    } = useVehicleCosts(vehicleId);
    const [period, setPeriod] = useState<CostPeriod>("all");
    const [form, setForm] = useState<Expense | "new" | null>(null);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const from = PeriodStart(period);
    const spent = AllCosts(records, fuel, expenses, CostsUntil(vehicle));
    const costs = CostsByCategory(spent, from);
    const total = TotalCost(costs);
    const rate = CostPerDistance(total, readings, vehicle?.odometer, from, unit);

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
                        detail={rate || undefined}
                        actions={
                            <Text className="text-xl font-bold tabular-nums">
                                {FormatCurrency(total)}
                            </Text>
                        }
                    />
                    {costs.length === 0 ? (
                        <EmptyState icon="fa-solid fa-chart-simple" message="No costs." />
                    ) : (
                        <>
                            <MonthChart months={CostsByMonth(spent, period)} />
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
                        </>
                    )}
                    <SectionHeader
                        title="Other expenses"
                        actions={
                            <Button
                                text="Log"
                                icon="fa-solid fa-plus"
                                onClick={() => setForm("new")}
                            />
                        }
                    />
                    {expenses.map((expense) => (
                        <ExpenseRow
                            key={expense.id}
                            expense={expense}
                            onPress={() => setForm(expense)}
                        />
                    ))}
                </>
            )}
            {form && (
                <ExpenseFormModal
                    expense={form === "new" ? null : form}
                    onSave={saveExpense}
                    onDelete={deleteExpense}
                    onClose={() => setForm(null)}
                />
            )}
        </Page>
    );
};

export default CostsPage;
