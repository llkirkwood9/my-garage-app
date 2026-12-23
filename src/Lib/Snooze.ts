import { ReadStored, StorageKeys, WriteStored } from "./Storage";

/** A notification put off, kept because rescheduling clears everything the system holds. */
export type Snoozed = {
    /** What it is about, such as "reminder:5". */
    key: string;
    title: string;
    body: string;
    url: string;
    doneUrl?: string;
    /** When it comes back, as an ISO timestamp. */
    at: string;
};

/**
 * The notifications put off and not back yet.
 * @returns The notifications.
 */
export const ReadSnoozed = (): Snoozed[] => {
    const now = new Date().toISOString();
    return (ReadStored<Snoozed[]>(StorageKeys.snoozed) ?? []).filter((s) => s.at > now);
};

/**
 * Forgets a put-off notification, once what it was about has been dealt with.
 * @param key What it is about.
 */
export const ClearSnoozed = (key: string): void => {
    const snoozed = ReadSnoozed();
    if (snoozed.some((s) => s.key === key))
        WriteStored(
            StorageKeys.snoozed,
            snoozed.filter((s) => s.key !== key)
        );
};

/**
 * Remembers a put-off notification, in place of any earlier one about the same thing.
 * @param snoozed The notification.
 */
export const SaveSnoozed = (snoozed: Snoozed): void =>
    WriteStored(StorageKeys.snoozed, [
        ...ReadSnoozed().filter((s) => s.key !== snoozed.key),
        snoozed,
    ]);
