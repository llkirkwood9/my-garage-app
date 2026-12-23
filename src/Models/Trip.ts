export type TripPurpose = "Business" | "Personal" | "Medical" | "Charity";

/** One trip, by its odometer readings. */
export type Trip = {
    id?: number;
    vehicleId?: number;
    /** yyyy-mm-dd. */
    tripDate?: string;
    purpose?: TripPurpose;
    startOdometer?: number | null;
    endOdometer?: number | null;
    notes?: string;
    createdAt?: string;
};
