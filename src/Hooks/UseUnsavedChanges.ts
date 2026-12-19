import { usePreventRemove } from "expo-router";
import { useState } from "react";

/**
 * Stops an editing screen closing while it has changes that aren't saved, until the user says to
 * discard them.
 * @param dirty Whether anything has changed.
 * @returns Whether to ask, the two answers, and allowLeaving for the screen's own save and delete.
 */
export const useUnsavedChanges = (dirty: boolean) => {
    const [leaving, setLeaving] = useState<boolean>(false);
    const [blocked, setBlocked] = useState<{ repeat: () => void } | null>(null);
    const disablePrevention = usePreventRemove(dirty && !leaving, ({ repeat }) =>
        setBlocked({ repeat })
    );

    /**
     * Lets the screen close without asking. Call just before navigating away.
     */
    const allowLeaving = () => {
        setLeaving(true);
        disablePrevention();
    };

    /**
     * Drops the changes and carries on to wherever the user was going.
     */
    const discard = () => {
        setLeaving(true);
        setBlocked(null);
        blocked?.repeat();
    };

    /**
     * Stays on the screen.
     */
    const keepEditing = () => setBlocked(null);

    return { confirming: blocked !== null, discard, keepEditing, allowLeaving };
};
