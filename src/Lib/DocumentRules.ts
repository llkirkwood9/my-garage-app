import type { Settings } from "../Models/Settings";
import type { VehicleDocument } from "../Models/VehicleDocument";
import { FormatRelativeDays, FormatShortDate, FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ReminderStateOf } from "./ReminderRules";

/**
 * Whether a document has expired, or will within the reminder lead days.
 * @param document The document.
 * @param settings The lead days.
 * @returns True when it needs renewing.
 */
export const NeedsRenewal = (document: VehicleDocument, settings: Required<Settings>): boolean =>
    Boolean(document.expiryDate) &&
    ReminderStateOf({ dueDate: document.expiryDate }, settings) !== "Upcoming";

/**
 * Whether a document's expiry date has passed. It is still good on the day itself.
 * @param document The document.
 * @param today Today's yyyy-mm-dd.
 * @returns True when it has expired.
 */
export const HasExpired = (document: VehicleDocument, today: string = Today()): boolean =>
    Boolean(document.expiryDate) && document.expiryDate! < today;

/**
 * When a document expires, for people: "Expires Jan 4, 2027 (in 16 days)".
 * @param document The document.
 * @returns The text, or empty when it doesn't expire.
 */
export const FormatExpiry = (document: VehicleDocument): string =>
    document.expiryDate
        ? `${HasExpired(document) ? "Expired" : "Expires"} ${FormatShortDate(document.expiryDate)} (${FormatRelativeDays(document.expiryDate)})`
        : "";

/**
 * Checks a document before it is saved.
 * @param document The document.
 * @returns The problem, or null when it is fine.
 */
export const ValidateDocument = (document: VehicleDocument): string | null => {
    if (!document.title?.trim()) return "Give the document a name.";
    if (document.title.length > Limits.title) return "The name is too long.";
    if (document.expiryDate && !FromDateValue(document.expiryDate))
        return "Pick a valid expiry date.";
    if ((document.notes ?? "").length > Limits.notes) return "The notes are too long.";
    if ((document.attachments ?? []).length > Limits.attachments)
        return `A document can have at most ${Limits.attachments} attachments.`;
    return null;
};
