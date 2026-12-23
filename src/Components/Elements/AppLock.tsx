import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AppState, Keyboard, Modal, Platform, StyleSheet, View } from "react-native";
import { FullWindowOverlay } from "react-native-screens";
import Button from "./Button";
import Icon from "./Icon";
import { Authenticate } from "../../Lib/AppLock";
import { ReadSettings } from "../../Lib/SettingsStore";

type Props = {
    children: ReactNode;
};

/** How long the app can be away before it asks again. */
const GRACE_MS = 60_000;

/**
 * Holds the app back until its owner unlocks it, when that is turned on in Settings: when it opens,
 * and after it has been away for a minute. Nothing behind it is drawn until the first unlock; after
 * that the screens stay as they were, covered, so nothing half typed is lost.
 */
const AppLock = ({ children }: Props) => {
    const [locked, setLocked] = useState<boolean>(
        () => Platform.OS !== "web" && ReadSettings().appLock
    );
    const [opened, setOpened] = useState<boolean>(!locked);
    const leftAt = useRef<number | null>(null);

    useEffect(() => {
        if (Platform.OS === "web") return;
        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "background") {
                leftAt.current ??= Date.now();
            } else if (state === "active") {
                const away = leftAt.current === null ? 0 : Date.now() - leftAt.current;
                leftAt.current = null;
                if (away < GRACE_MS || !ReadSettings().appLock) return;
                Keyboard.dismiss();
                setLocked(true);
            }
        });
        return () => subscription.remove();
    }, []);

    const unlock = useCallback(() => {
        setLocked(false);
        setOpened(true);
    }, []);

    return (
        <>
            {opened && children}
            {locked &&
                (!opened ? (
                    <LockScreen onUnlock={unlock} />
                ) : Platform.OS === "ios" ? (
                    // Above everything, open sheets included, which a second sheet couldn't be.
                    <FullWindowOverlay>
                        <LockScreen onUnlock={unlock} />
                    </FullWindowOverlay>
                ) : (
                    <Modal visible statusBarTranslucent onRequestClose={() => undefined}>
                        <LockScreen onUnlock={unlock} />
                    </Modal>
                ))}
        </>
    );
};

/** Asks straight away, with a button to ask again. */
const LockScreen = ({ onUnlock }: { onUnlock: () => void }) => {
    const [asking, setAsking] = useState<boolean>(true);

    const ask = useCallback(async () => {
        setAsking(true);
        const passed = await Authenticate("Unlock Wrenchkeeper");
        setAsking(false);
        if (passed) onUnlock();
    }, [onUnlock]);

    useEffect(() => {
        ask();
    }, [ask]);

    return (
        <View
            style={StyleSheet.absoluteFill}
            className="items-center justify-center gap-6 bg-zinc-100 p-8 dark:bg-zinc-900"
        >
            <Icon icon="fa-solid fa-lock" className="text-5xl text-green-700 dark:text-green-400" />
            <Button text="Unlock" icon="fa-solid fa-unlock" onClick={ask} disabled={asking} />
        </View>
    );
};

export default AppLock;
