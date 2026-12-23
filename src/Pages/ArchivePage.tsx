import { Stack } from "expo-router";
import { View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import DateField from "../Components/Elements/DateField";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SaveBar from "../Components/Elements/SaveBar";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import ToggleRow from "../Components/Elements/ToggleRow";
import { useArchive } from "../Hooks/useArchive";
import { Today } from "../Lib/Format";
import { Screens } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

/**
 * Takes a vehicle out of the garage and stops its notifications, keeping its history. If it was
 * sold, when, for how much and at what reading.
 */
const ArchivePage = ({ vehicleId }: Props) => {
    const { vehicle, form, loading, saving, notFound, unit, setField, save } =
        useArchive(vehicleId);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    return (
        <Page
            edges={["left", "right"]}
            overlay={
                !loading && (
                    <SaveBar>
                        <Button
                            text={vehicle?.archivedAt ? "Save" : "Archive"}
                            icon={
                                vehicle?.archivedAt
                                    ? "fa-solid fa-check"
                                    : "fa-solid fa-box-archive"
                            }
                            onClick={save}
                            loading={saving}
                            className="flex-1"
                        />
                    </SaveBar>
                )
            }
        >
            <Stack.Screen options={{ title: Screens.archive.title }} />
            {loading ? (
                <ListSkeleton rows={2} />
            ) : (
                <>
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {VehicleName(vehicle)}
                    </Text>
                    <Card className="gap-3">
                        <ToggleRow
                            label="Sold"
                            value={form.sold}
                            onChange={(sold) => setField("sold", sold)}
                        />
                        {form.sold && (
                            <>
                                <DateField
                                    label="Sale date"
                                    value={form.saleDate}
                                    onChange={(value) => setField("saleDate", value)}
                                    maximum={Today()}
                                />
                                <View className="flex-row gap-3">
                                    <TextField
                                        label="Price"
                                        value={form.salePrice}
                                        onChange={(value) => setField("salePrice", value)}
                                        placeholder="0.00"
                                        inputMode="decimal"
                                        className="flex-1"
                                    />
                                    <TextField
                                        label={`Odometer (${unit})`}
                                        value={form.odometer}
                                        onChange={(value) => setField("odometer", value)}
                                        inputMode="numeric"
                                        className="flex-1"
                                    />
                                </View>
                            </>
                        )}
                    </Card>
                </>
            )}
        </Page>
    );
};

export default ArchivePage;
