import { View } from "react-native";
import Badge from "../Elements/Badge";
import Card from "../Elements/Card";
import Icon from "../Elements/Icon";
import Text from "../Elements/Text";
import type { Settings } from "../../Models/Settings";
import type { VehicleDocument } from "../../Models/VehicleDocument";
import { FormatExpiry, HasExpired, NeedsRenewal } from "../../Lib/DocumentRules";

type Props = {
    document: VehicleDocument;
    settings: Required<Settings>;
    showVehicle?: boolean;
    onPress: () => void;
};

/**
 * One document, with a badge once it needs renewing. Tap it to open it.
 */
const DocumentRow = ({ document, settings, showVehicle = false, onPress }: Props) => {
    const expiry = FormatExpiry(document);
    return (
        <Card onPress={onPress} label={document.title} className="flex-row items-center gap-3">
            <View className="flex-1 gap-0.5">
                <Text className="text-base font-semibold" numberOfLines={1}>
                    {document.title}
                </Text>
                {showVehicle && (
                    <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                        {document.vehicleName}
                    </Text>
                )}
                {expiry ? (
                    <Text className="text-sm text-zinc-600 dark:text-zinc-300">{expiry}</Text>
                ) : null}
            </View>
            {HasExpired(document) ? (
                <Badge tone="red" text="Expired" />
            ) : NeedsRenewal(document, settings) ? (
                <Badge tone="amber" text="Expires soon" />
            ) : null}
            {(document.attachmentCount ?? 0) > 0 && (
                <View className="flex-row items-center gap-1">
                    <Icon icon="fa-solid fa-paperclip" className="text-xs text-zinc-500" />
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                        {document.attachmentCount}
                    </Text>
                </View>
            )}
        </Card>
    );
};

export default DocumentRow;
