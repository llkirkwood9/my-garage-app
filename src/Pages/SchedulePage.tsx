import { Stack } from "expo-router";
import { View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SaveBar from "../Components/Elements/SaveBar";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import ToggleRow from "../Components/Elements/ToggleRow";
import { useSchedule } from "../Hooks/useSchedule";
import { Screens } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

/**
 * Common services to tick, each becoming a repeating reminder counted from today and the current
 * odometer. Opens by itself after a vehicle is added.
 */
const SchedulePage = ({ vehicleId }: Props) => {
    const {
        vehicle,
        services,
        chosenCount,
        odometer,
        loading,
        saving,
        notFound,
        unit,
        setOdometer,
        setService,
        save,
    } = useSchedule(vehicleId);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    return (
        <Page
            edges={["left", "right"]}
            overlay={
                services.length > 0 && (
                    <SaveBar>
                        <Button
                            text={
                                chosenCount
                                    ? `Add ${chosenCount} reminder${chosenCount === 1 ? "" : "s"}`
                                    : "Add reminders"
                            }
                            icon="fa-solid fa-check"
                            onClick={save}
                            loading={saving}
                            disabled={chosenCount === 0}
                            className="flex-1"
                        />
                    </SaveBar>
                )
            }
        >
            <Stack.Screen options={{ title: Screens.schedule.title }} />
            {loading ? (
                <ListSkeleton rows={5} />
            ) : services.length === 0 ? (
                <EmptyState
                    icon="fa-solid fa-calendar-check"
                    message="Every common service has a reminder."
                />
            ) : (
                <>
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {VehicleName(vehicle)}
                    </Text>
                    {(vehicle?.odometer === null || vehicle?.odometer === undefined) && (
                        <Card>
                            <TextField
                                label={`Odometer (${unit})`}
                                value={odometer}
                                onChange={setOdometer}
                                inputMode="numeric"
                            />
                        </Card>
                    )}
                    {services.map((service) => (
                        <Card key={service.title} className="gap-3">
                            <ToggleRow
                                label={service.title}
                                value={service.on}
                                onChange={(on) => setService(service.title, { on })}
                            />
                            {service.on && (
                                <View className="flex-row gap-3">
                                    <TextField
                                        label="Every (months)"
                                        value={service.months}
                                        onChange={(months) => setService(service.title, { months })}
                                        inputMode="numeric"
                                        className="flex-1"
                                    />
                                    <TextField
                                        label={`Every (${unit})`}
                                        value={service.distance}
                                        onChange={(distance) =>
                                            setService(service.title, { distance })
                                        }
                                        inputMode="numeric"
                                        className="flex-1"
                                    />
                                </View>
                            )}
                        </Card>
                    ))}
                </>
            )}
        </Page>
    );
};

export default SchedulePage;
