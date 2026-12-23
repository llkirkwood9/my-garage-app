import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import Text from "../Components/Elements/Text";
import TireFormModal from "../Components/Tires/TireFormModal";
import WheelsCard from "../Components/Tires/WheelsCard";
import { useVehicleLog } from "../Hooks/useVehicleLog";
import type { TireLog } from "../Models/TireLog";
import { FormatDistance, FormatShortDate } from "../Lib/Format";
import { EstimateDate } from "../Lib/MileageRules";
import { Screens } from "../Lib/Screens";
import { EstimateReplacement, FormatTread, TIRE_KINDS, WHEELS } from "../Lib/TireRules";
import { VehicleName } from "../Lib/VehicleRules";
import { DeleteTireLog, GetTireLogs, SaveTireLog } from "../Services/TireServices";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

const SERVICES = { get: GetTireLogs, save: SaveTireLog, remove: DeleteTireLog, noun: "Tire log" };

/**
 * A vehicle's tires: how they were last measured, when they'll probably need replacing, and every
 * check, rotation and new set.
 */
const TiresPage = ({ vehicleId }: Props) => {
    const { vehicle, entries, readings, loading, notFound, unit, saveEntry, deleteEntry } =
        useVehicleLog<TireLog>(vehicleId, SERVICES);
    const [form, setForm] = useState<TireLog | "new" | null>(null);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const measured = entries.find((log) =>
        WHEELS.some(({ wheel }) => {
            const { tread, pressure } = log.wheels![wheel];
            return typeof tread === "number" || typeof pressure === "number";
        })
    );
    const replaceAt = EstimateReplacement(entries, unit);
    const odometer = vehicle?.odometer;
    const replaceOn = replaceAt === null ? null : EstimateDate(replaceAt, readings, odometer);
    const replaceText =
        replaceAt === null
            ? ""
            : replaceAt <= (odometer ?? 0)
              ? "Probably due for replacement"
              : `Replace around ${FormatDistance(replaceAt, unit)}${replaceOn ? `, ${FormatShortDate(replaceOn)}` : ""}`;

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.tires.title }} />
            {loading ? (
                <ListSkeleton rows={4} />
            ) : (
                <>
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
                    {measured && <WheelsCard log={measured} unit={unit} />}
                    {replaceText ? (
                        <Card>
                            <Text className="font-semibold">{replaceText}</Text>
                        </Card>
                    ) : null}
                    {entries.length === 0 ? (
                        <EmptyState icon="fa-solid fa-circle-dot" message="No tire logs." />
                    ) : (
                        <View className="gap-3">
                            {entries.map((log) => (
                                <TireRow
                                    key={log.id}
                                    log={log}
                                    detail={[
                                        FormatDistance(log.odometer, unit),
                                        TreadRange(log, unit),
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                    onPress={() => setForm(log)}
                                />
                            ))}
                        </View>
                    )}
                </>
            )}
            {form && !loading && (
                <TireFormModal
                    log={form === "new" ? null : form}
                    odometer={odometer}
                    unit={unit}
                    onSave={saveEntry}
                    onDelete={deleteEntry}
                    onClose={() => setForm(null)}
                />
            )}
        </Page>
    );
};

/**
 * A log's thinnest and deepest tread: "6/32 in to 7/32 in".
 * @param log The log.
 * @param unit Miles or kilometres.
 * @returns The range, one depth when all are the same, or empty when none was measured.
 */
const TreadRange = (log: TireLog, unit: "mi" | "km"): string => {
    const treads = WHEELS.map(({ wheel }) => log.wheels![wheel].tread).filter(
        (tread) => typeof tread === "number"
    );
    if (treads.length === 0) return "";
    const [least, most] = [Math.min(...treads), Math.max(...treads)];
    return least === most
        ? FormatTread(least, unit)
        : `${FormatTread(least, unit)} to ${FormatTread(most, unit)}`;
};

type TireRowProps = {
    log: TireLog;
    detail: string;
    onPress: () => void;
};

/** One tire log. Tap it to edit. */
const TireRow = ({ log, detail, onPress }: TireRowProps) => (
    <Card
        onPress={onPress}
        label={`${TIRE_KINDS[log.kind!]} ${FormatShortDate(log.logDate)}`}
        className="gap-0.5"
    >
        <View className="flex-row justify-between gap-3">
            <Text className="text-base font-semibold">{TIRE_KINDS[log.kind!]}</Text>
            <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                {FormatShortDate(log.logDate)}
            </Text>
        </View>
        {detail ? <Text className="text-sm text-zinc-600 dark:text-zinc-300">{detail}</Text> : null}
        {log.notes ? (
            <Text className="text-xs text-zinc-500 dark:text-zinc-400" numberOfLines={1}>
                {log.notes}
            </Text>
        ) : null}
    </Card>
);

export default TiresPage;
