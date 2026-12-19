import { Switch, View } from "react-native";
import Text from "./Text";
import { cx } from "../../Lib/ClassNames";

type Props = {
    label: string;
    value: boolean;
    onChange: (value: boolean) => void;
    className?: string;
};

/**
 * A labelled on/off switch, the full width of its container.
 */
const ToggleRow = ({ label, value, onChange, className = "" }: Props) => (
    <View className={cx("min-h-[48px] flex-row items-center gap-3", className)}>
        <Text className="flex-1 text-base">{label}</Text>
        <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
);

export default ToggleRow;
