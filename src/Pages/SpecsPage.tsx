import { Stack } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import DiscardChanges from "../Components/Elements/DiscardChanges";
import IconButton from "../Components/Elements/IconButton";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SaveBar from "../Components/Elements/SaveBar";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import { useSpecs } from "../Hooks/useSpecs";
import { Limits } from "../Lib/Limits";
import { Screens } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

/**
 * A vehicle's specs and part numbers, for looking up at the parts counter.
 */
const SpecsPage = ({ vehicleId }: Props) => {
    const {
        vehicle,
        common,
        custom,
        loading,
        saving,
        notFound,
        unsavedChanges,
        setValue,
        addSpec,
        removeSpec,
        save,
    } = useSpecs(vehicleId);
    const [newName, setNewName] = useState<string>("");

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const add = () => {
        if (addSpec(newName)) setNewName("");
    };

    return (
        <Page
            edges={["left", "right"]}
            overlay={
                !loading && (
                    <SaveBar>
                        <Button
                            text="Save"
                            icon="fa-solid fa-check"
                            onClick={save}
                            loading={saving}
                            className="flex-1"
                        />
                    </SaveBar>
                )
            }
        >
            <Stack.Screen options={{ title: Screens.specs.title }} />
            {loading ? (
                <ListSkeleton rows={5} />
            ) : (
                <>
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {VehicleName(vehicle)}
                    </Text>
                    <Card className="gap-3">
                        {common.map((spec) => (
                            <TextField
                                key={spec.name}
                                label={spec.name}
                                value={spec.value}
                                onChange={(value) => setValue(spec.name, value)}
                                maxLength={Limits.specValue}
                            />
                        ))}
                        {custom.map((spec) => (
                            <View key={spec.name} className="flex-row items-end gap-2">
                                <TextField
                                    label={spec.name}
                                    value={spec.value}
                                    onChange={(value) => setValue(spec.name, value)}
                                    maxLength={Limits.specValue}
                                    className="flex-1"
                                />
                                <IconButton
                                    icon="fa-solid fa-trash"
                                    label={`Remove ${spec.name}`}
                                    onPress={() => removeSpec(spec.name)}
                                    danger
                                    className="h-12 w-12"
                                />
                            </View>
                        ))}
                    </Card>
                    <Card className="flex-row items-end gap-2">
                        <TextField
                            label="Add a spec"
                            value={newName}
                            onChange={setNewName}
                            placeholder="Spark plugs"
                            maxLength={Limits.specName}
                            onSubmit={add}
                            className="flex-1"
                        />
                        <Button
                            icon="fa-solid fa-plus"
                            title="Add spec"
                            onClick={add}
                            disabled={!newName.trim()}
                        />
                    </Card>
                </>
            )}
            <DiscardChanges changes={unsavedChanges} />
        </Page>
    );
};

export default SpecsPage;
