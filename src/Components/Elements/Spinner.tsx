import { ActivityIndicator } from "react-native";
import { useTheme } from "../../Hooks/UseTheme";

type Props = {
    size?: "small" | "large";
};

/**
 * Inline busy indicator - the system spinner, in the app's green.
 */
const Spinner = ({ size = "small" }: Props) => {
    const { isDark } = useTheme();
    return <ActivityIndicator size={size} color={isDark ? "#4ade80" : "#15803d"} />;
};

export default Spinner;
