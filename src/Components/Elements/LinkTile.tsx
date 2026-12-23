import Card from "./Card";
import Icon from "./Icon";
import Text from "./Text";

type Props = {
    icon: string;
    label: string;
    onPress: () => void;
};

/**
 * A small tile that opens a screen or sheet. Four sit side by side.
 */
const LinkTile = ({ icon, label, onPress }: Props) => (
    <Card onPress={onPress} label={label} className="flex-1 items-center gap-1 px-1 py-3">
        <Icon icon={icon} className="text-lg text-green-700 dark:text-green-400" />
        <Text className="text-xs font-semibold" numberOfLines={1}>
            {label}
        </Text>
    </Card>
);

export default LinkTile;
