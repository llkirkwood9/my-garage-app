import type { Attachment } from "./Attachment";

/** One of several services on the same record. */
export type MaintenanceItem = {
    name: string;
    category?: string;
    /** What it cost, in cents. */
    costCents?: number | null;
};

/** A service or repair done to a vehicle. */
export type MaintenanceRecord = {
    id?: number;
    vehicleId?: number;
    title?: string;
    category?: string;
    /** The day it was done, yyyy-mm-dd. */
    serviceDate?: string;
    odometer?: number | null;
    /** What it cost, in cents; the services' total when there are several. */
    costCents?: number | null;
    /** The services, when there are several; empty for one, which is the record itself. */
    items?: MaintenanceItem[];
    /** The last day it is under warranty, yyyy-mm-dd. */
    warrantyDate?: string | null;
    /** The reading its warranty runs out at. */
    warrantyOdometer?: number | null;
    shop?: string;
    notes?: string;
    /** Receipts; returned with a single record, saved alongside it. */
    attachments?: Attachment[];
    /** How many receipts it has; returned in lists, not saved. */
    attachmentCount?: number;
    createdAt?: string;
};
