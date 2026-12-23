import { Stack } from "expo-router";
import { Linking, View } from "react-native";
import Badge from "../Components/Elements/Badge";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import Text from "../Components/Elements/Text";
import { useRecalls } from "../Hooks/useRecalls";
import { Screens } from "../Lib/Screens";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

const VIN_CHECK_URL = "https://www.nhtsa.gov/recalls";

/**
 * Safety recalls for a vehicle's year, make and model, looked up when asked.
 */
const RecallsPage = ({ vehicleId }: Props) => {
    const { vehicle, recalls, hasReminder, loading, checking, notFound, canCheck, check, remind } =
        useRecalls(vehicleId);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.recalls.title }} />
            {loading ? (
                <ListSkeleton rows={3} />
            ) : !canCheck ? (
                <EmptyState
                    icon="fa-solid fa-triangle-exclamation"
                    message="Add the vehicle's year, make and model first."
                />
            ) : (
                <>
                    <SectionHeader
                        title={`${vehicle!.year} ${vehicle!.make} ${vehicle!.model}`}
                        detail={recalls ? String(recalls.length) : undefined}
                    />
                    {!recalls ? (
                        <Button
                            text="Check recalls"
                            icon="fa-solid fa-magnifying-glass"
                            onClick={check}
                            loading={checking}
                        />
                    ) : (
                        <>
                            {/* The lookup is by model, so it can't say what applies to this one. */}
                            <Card className="gap-3">
                                <Text className="text-sm">
                                    {recalls.length
                                        ? "These cover the model, not your vehicle. Check your VIN to see what applies."
                                        : "No recalls listed for this model. Check your VIN to be sure."}
                                </Text>
                                <Button
                                    text="Check VIN at nhtsa.gov"
                                    icon="fa-solid fa-arrow-up-right-from-square"
                                    onClick={() => Linking.openURL(VIN_CHECK_URL)}
                                    className="bg-zinc-600 dark:bg-zinc-600"
                                />
                            </Card>
                            {recalls.map((recall) => (
                                <Card key={recall.campaign} className="gap-2">
                                    <View className="flex-row flex-wrap items-center gap-2">
                                        <Text className="text-base font-semibold">
                                            {recall.component}
                                        </Text>
                                        {recall.parkIt && <Badge text="Do not drive" tone="red" />}
                                    </View>
                                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                                        {recall.campaign}
                                    </Text>
                                    {[recall.summary, recall.consequence, recall.remedy]
                                        .filter(Boolean)
                                        .map((text) => (
                                            <Text key={text} className="text-sm">
                                                {text}
                                            </Text>
                                        ))}
                                    {hasReminder(recall) ? (
                                        <Badge text="Reminder added" tone="green" />
                                    ) : (
                                        <Button
                                            text="Add reminder"
                                            icon="fa-solid fa-bell"
                                            onClick={() => remind(recall)}
                                            className="self-start bg-zinc-600 dark:bg-zinc-600"
                                        />
                                    )}
                                </Card>
                            ))}
                        </>
                    )}
                </>
            )}
        </Page>
    );
};

export default RecallsPage;
