import type { Attachment } from "./Attachment";

/** How an inspected item looks: fine, keep an eye on it, needs work, or doesn't apply. */
export type InspectionStatus = "Green" | "Yellow" | "Red" | "NA";

/** One line of an inspection. */
export type InspectionItem = {
    id?: number;
    inspectionId?: number;
    name?: string;
    status?: InspectionStatus;
    notes?: string;
    /** Days after the inspection to be reminded; null uses the setting for its colour. */
    followUpDays?: number | null;
    /** yyyy-mm-dd; worked out when the inspection is saved, for yellow and red items only. */
    followUpDate?: string | null;
    /** Set when a yellow or red item has been dealt with, which stops its reminder. */
    resolvedAt?: string | null;
    sortOrder?: number;
    attachments?: Attachment[];
};

/** A walk-around of a vehicle. */
export type Inspection = {
    id?: number;
    vehicleId?: number;
    /** yyyy-mm-dd. */
    inspectionDate?: string;
    odometer?: number | null;
    inspector?: string;
    notes?: string;
    items?: InspectionItem[];
    /** Counts by colour; returned in lists, not saved. */
    greenCount?: number;
    yellowCount?: number;
    redCount?: number;
    createdAt?: string;
};

/** A yellow or red item still waiting to be dealt with, for the reminders list. */
export type FollowUp = {
    itemId?: number;
    inspectionId?: number;
    vehicleId?: number;
    vehicleName?: string;
    name?: string;
    status?: InspectionStatus;
    notes?: string;
    inspectionDate?: string;
    followUpDate?: string | null;
};
