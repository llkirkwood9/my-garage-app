/** Something coming due on a vehicle, by date, by odometer, or whichever comes first. */
export type Reminder = {
    id?: number;
    vehicleId?: number;
    title?: string;
    notes?: string;
    /** yyyy-mm-dd, or null when it is due by odometer only. */
    dueDate?: string | null;
    dueOdometer?: number | null;
    /** When done, the next one is due this many months later. */
    repeatMonths?: number | null;
    /** When done, the next one is due this much further on the odometer. */
    repeatDistance?: number | null;
    /** 0 none, 1 "due soon", 2 "due" - how far the odometer alerts have gone, so each fires once. */
    mileageAlerted?: number;
    /** Set when a one-off reminder is done; a repeating one rolls forward instead. */
    completedAt?: string | null;
    /** yyyy-mm-dd the due odometer will probably be reached; returned, not saved. */
    estimatedDate?: string | null;
    /** The vehicle's name and odometer; returned, not saved. */
    vehicleName?: string;
    vehicleOdometer?: number | null;
    createdAt?: string;
};
