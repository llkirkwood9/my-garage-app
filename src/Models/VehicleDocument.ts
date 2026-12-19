import type { Attachment } from "./Attachment";

/** A vehicle's paperwork: insurance, registration, a warranty. */
export type VehicleDocument = {
    id?: number;
    vehicleId?: number;
    title?: string;
    notes?: string;
    /** yyyy-mm-dd, or null when it doesn't expire. */
    expiryDate?: string | null;
    /** Its photos; returned with a single document, saved alongside it. */
    attachments?: Attachment[];
    /** How many photos it has; returned in lists, not saved. */
    attachmentCount?: number;
    /** Returned, not saved. */
    vehicleName?: string;
    createdAt?: string;
};
