import { Toast } from "./Toast";

/**
 * Runs a database call so that it never throws, as the CFS services wrap their API calls: a
 * failure is logged, shown as a toast, and answered with the failure value, so a hook can write
 * `(await GetVehicles()) ?? []`.
 * @param action The work.
 * @param failure What to return when it fails: null, false or [].
 * @param message The toast shown on failure.
 * @returns The work's result, or the failure value.
 */
export const CallDb = async <T, F>(
    action: () => Promise<T>,
    failure: F,
    message = "Something went wrong saving to the device. Try again."
): Promise<T | F> => {
    try {
        return await action();
    } catch (error) {
        console.error(message, error);
        Toast.Error(message);
        return failure;
    }
};

/**
 * Shows a validation problem and answers with the failure value; the services' version of a 400.
 * @param problem The rule's message, or null when there is none.
 * @returns True when there was a problem.
 */
export const Rejected = (problem: string | null): boolean => {
    if (problem === null) return false;
    Toast.Warning(problem);
    return true;
};
