import * as LocalAuthentication from "expo-local-authentication";

/**
 * Whether this device has a screen lock to check: a face, fingerprint or passcode.
 * @returns True when it does.
 */
export const HasScreenLock = async (): Promise<boolean> =>
    (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;

/**
 * Asks for the device's face, fingerprint or passcode. A device whose screen lock was since
 * removed has nothing to ask for, so it passes rather than shutting its owner out for good.
 * @param message What it is for.
 * @returns True when it passed.
 */
export const Authenticate = async (message: string): Promise<boolean> => {
    try {
        if (!(await HasScreenLock())) return true;
        return (await LocalAuthentication.authenticateAsync({ promptMessage: message })).success;
    } catch (error) {
        console.warn("Authentication failed", error);
        return false;
    }
};
