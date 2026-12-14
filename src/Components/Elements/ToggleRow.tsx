import { Switch, View } from "react-native";
import Text from "./Text";
import { cx } from "../../Lib/ClassNames";

type Props = {
    label: string;
    hint?: string;
    value: boolean;
    onChange: (value: boolean) => void;
    className?: string;
};

/**
 * A labelled on/off switch, the full width of its container.
 */
const ToggleRow = ({ label, hint, value, onChange, className = "" }: Props) => (
    <View className={cx("min-h-[48px] flex-row items-center gap-3", className)}>
        <View className="flex-1">
            <Text className="text-base">{label}</Text>
            {hint && <Text className="text-xs text-zinc-500 dark:text-zinc-400">{hint}</Text>}
        </View>
        <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
);

export default ToggleRow;
