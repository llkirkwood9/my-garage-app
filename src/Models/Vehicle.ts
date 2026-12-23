/** A vehicle in the garage. */
export type Vehicle = {
    id?: number;
    /** What the owner calls it, e.g. "Daily driver". Falls back to year, make and model. */
    name?: string;
    year?: number | null;
    make?: string;
    model?: string;
    trim?: string;
    vin?: string;
    licensePlate?: string;
    /** The highest reading logged anywhere for this vehicle. */
    odometer?: number | null;
    notes?: string;
    /** The vehicle's photo, resolved to a file on the device; returned, not saved. */
    photoUri?: string | null;
    /** The photo's file name in the app's photo folder. */
    photoFileName?: string | null;
    /** yyyy-mm-dd it was put away; null while it is in the garage. */
    archivedAt?: string | null;
    /** yyyy-mm-dd, when it was archived because it was sold. */
    saleDate?: string | null;
    salePriceCents?: number | null;
    createdAt?: string;
};

/** A vehicle with what needs attention, for the garage list; the counts are returned, not saved. */
export type VehicleSummary = Vehicle & {
    overdueCount?: number;
    dueSoonCount?: number;
    followUpCount?: number;
    lastServiceDate?: string | null;
};
