import type { ReactNode } from "react";
import { Platform, Pressable, View } from "react-native";
import { cx } from "../../Lib/ClassNames";

type Props = {
    children: ReactNode;
    className?: string;
    /** Makes the whole card a button. */
    onPress?: () => void;
    /** What a screen reader says for a card that is a button. */
    label?: string;
};

/**
 * A white panel on the grey page. Raised with raised-* rather than shadow-*, which sets CSS
 * variables NativeWind can't handle well.
 */
const Card = ({ children, className = "", onPress, label }: Props) => {
    const classes = cx("rounded-2xl bg-white p-4 raised-sm dark:bg-zinc-800", className);
    if (!onPress) return <View className={classes}>{children}</View>;
    return (
        <Pressable
            onPress={onPress}
            // On the web a "button" is a real <button>, which can't hold the buttons some cards
            // have (a reminder's Done); a card opens its record, so it's a link there.
            accessibilityRole={Platform.OS === "web" ? "link" : "button"}
            accessibilityLabel={label}
            className={cx(classes, "active:opacity-80")}
        >
            {children}
        </Pressable>
    );
};

export default Card;
