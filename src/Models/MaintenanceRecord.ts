import type { Attachment } from "./Attachment";

/** A service or repair done to a vehicle. */
export type MaintenanceRecord = {
    id?: number;
    vehicleId?: number;
    title?: string;
    category?: string;
    /** The day it was done, yyyy-mm-dd. */
    serviceDate?: string;
    odometer?: number | null;
    /** What it cost, in cents. */
    costCents?: number | null;
    shop?: string;
    notes?: string;
    /** Receipts; returned with a single record, saved alongside it. */
    attachments?: Attachment[];
    /** How many receipts it has; returned in lists, not saved. */
    attachmentCount?: number;
    createdAt?: string;
};
