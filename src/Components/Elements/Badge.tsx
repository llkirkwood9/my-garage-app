import { View } from "react-native";
import Text from "./Text";
import { cx } from "../../Lib/ClassNames";

/** The badge colours: red for overdue, amber for soon, sky for information, grey for done. */
export type BadgeTone = "red" | "amber" | "green" | "sky" | "zinc";

const tones: Record<BadgeTone, string> = {
    red: "bg-red-100 dark:bg-red-950/60",
    amber: "bg-amber-100 dark:bg-amber-950/60",
    green: "bg-green-100 dark:bg-green-950/60",
    sky: "bg-sky-100 dark:bg-sky-950/60",
    zinc: "bg-zinc-100 dark:bg-zinc-700",
};

const texts: Record<BadgeTone, string> = {
    red: "text-red-800 dark:text-red-300",
    amber: "text-amber-800 dark:text-amber-300",
    green: "text-green-800 dark:text-green-300",
    sky: "text-sky-800 dark:text-sky-300",
    zinc: "text-zinc-700 dark:text-zinc-300",
};

type Props = {
    text: string;
    tone?: BadgeTone;
};

/**
 * A small coloured label: "Overdue", "2 follow-ups".
 */
const Badge = ({ text, tone = "zinc" }: Props) => (
    <View className={cx("self-start rounded-full px-2.5 py-0.5", tones[tone])}>
        <Text className={cx("text-xs font-semibold", texts[tone])}>{text}</Text>
    </View>
);

export default Badge;
