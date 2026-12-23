/** Checked where they are, moved round, or replaced with a new set. */
export type TireLogKind = "Check" | "Rotation" | "New";

export type Wheel = "frontLeft" | "frontRight" | "rearLeft" | "rearRight";

/** One wheel's measurements. */
export type WheelReading = {
    /** Tenths of a 32nd of an inch (miles) or of a millimetre (kilometres). */
    tread?: number | null;
    /** psi (miles) or kPa (kilometres). */
    pressure?: number | null;
};

/** One look at a vehicle's tires. */
export type TireLog = {
    id?: number;
    vehicleId?: number;
    /** yyyy-mm-dd. */
    logDate?: string;
    odometer?: number | null;
    kind?: TireLogKind;
    wheels?: Record<Wheel, WheelReading>;
    notes?: string;
    createdAt?: string;
};
