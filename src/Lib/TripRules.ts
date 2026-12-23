import type { Trip, TripPurpose } from "../Models/Trip";
import { FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ValidOdometer } from "./VehicleRules";

export const TRIP_PURPOSES: TripPurpose[] = ["Business", "Personal", "Medical", "Charity"];

/**
 * How far a trip was.
 * @param trip The trip.
 * @returns The distance.
 */
export const TripDistance = (trip: Trip): number =>
    (trip.endOdometer ?? 0) - (trip.startOdometer ?? 0);

/**
 * The distance driven for each purpose.
 * @param trips The trips.
 * @returns The purposes with any trips, in their usual order.
 */
export const DistanceByPurpose = (trips: Trip[]): { purpose: TripPurpose; distance: number }[] =>
    TRIP_PURPOSES.map((purpose) => ({
        purpose,
        distance: trips
            .filter((trip) => trip.purpose === purpose)
            .reduce((sum, trip) => sum + TripDistance(trip), 0),
    })).filter(({ distance }) => distance > 0);

/**
 * Checks a trip before it is saved.
 * @param trip The trip.
 * @returns The problem, or null when it is fine.
 */
export const ValidateTrip = (trip: Trip): string | null => {
    if (!FromDateValue(trip.tripDate)) return "Pick the date.";
    if ((trip.tripDate ?? "") > Today()) return "The date can't be in the future.";
    if (!TRIP_PURPOSES.includes(trip.purpose!)) return "Pick a purpose.";
    const { startOdometer: start, endOdometer: end } = trip;
    if (typeof start !== "number" || !ValidOdometer(start))
        return "Enter the starting odometer as a whole number.";
    if (typeof end !== "number" || !ValidOdometer(end))
        return "Enter the ending odometer as a whole number.";
    if (end <= start) return "The ending odometer must be higher than the start.";
    if ((trip.notes ?? "").length > Limits.notes) return "The notes are too long.";
    return null;
};
