/** One fill-up. */
export type FuelLog = {
    id?: number;
    vehicleId?: number;
    /** The day, yyyy-mm-dd. */
    fillDate?: string;
    odometer?: number | null;
    /** Thousandths of a gallon (miles) or litre (kilometres). */
    volumeMilli?: number | null;
    /** What it cost, in cents. */
    costCents?: number | null;
    /** Filled to the top; economy can only be measured between two full tanks. */
    fullTank?: boolean;
    createdAt?: string;
};

/** Fuel used over a distance. */
export type Economy = {
    distance: number;
    volumeMilli: number;
};

/** A fill-up with the economy since the last full tank, when it can be worked out. */
export type FuelLogWithEconomy = FuelLog & { economy: Economy | null };
