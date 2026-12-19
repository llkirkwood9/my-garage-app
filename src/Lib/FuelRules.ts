import type { Economy, FuelLog, FuelLogWithEconomy } from "../Models/FuelLog";
import type { DistanceUnit } from "../Models/Settings";
import { FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ValidOdometer } from "./VehicleRules";

/**
 * The fuel unit that goes with a distance unit.
 * @param unit Miles or kilometres.
 * @returns "gal" or "L".
 */
export const VolumeUnit = (unit: DistanceUnit): string => (unit === "km" ? "L" : "gal");

/**
 * Reads a typed amount of fuel ("12.345") as thousandths.
 * @param text What was typed.
 * @returns Thousandths, null when blank, or NaN when it isn't a number.
 */
export const ParseVolume = (text: string): number | null => {
    const cleaned = text.replace(/[,\s]/g, "");
    if (!cleaned) return null;
    if (!/^(\d+(\.\d{0,3})?|\.\d{1,3})$/.test(cleaned)) return NaN;
    return Math.round(Number(cleaned) * 1000);
};

/**
 * Thousandths as the text a field starts with: "12.345".
 * @param volumeMilli The amount.
 * @returns The text, or empty when there is none.
 */
export const VolumeInput = (volumeMilli?: number | null): string =>
    volumeMilli === null || volumeMilli === undefined ? "" : String(volumeMilli / 1000);

/**
 * An amount of fuel with its unit: "12.345 gal".
 * @param volumeMilli The amount, in thousandths.
 * @param unit The distance unit, which decides gallons or litres.
 * @returns The amount, or an empty string when there is none.
 */
export const FormatVolume = (volumeMilli: number | null | undefined, unit: DistanceUnit): string =>
    volumeMilli === null || volumeMilli === undefined
        ? ""
        : `${VolumeInput(volumeMilli)} ${VolumeUnit(unit)}`;

/**
 * Checks a fill-up before it is saved.
 * @param log The fill-up.
 * @returns The problem, or null when it is fine.
 */
export const ValidateFuelLog = (log: FuelLog): string | null => {
    if (!FromDateValue(log.fillDate)) return "Pick the date.";
    if ((log.fillDate ?? "") > Today()) return "The date can't be in the future.";
    if (log.odometer === null || log.odometer === undefined || !ValidOdometer(log.odometer))
        return "Enter the odometer as a whole number.";
    const volume = log.volumeMilli;
    if (!volume || !Number.isInteger(volume) || volume < 0 || volume > Limits.volumeMilli)
        return "Enter how much fuel went in, like 12.345.";
    const cost = log.costCents;
    if (
        cost !== null &&
        cost !== undefined &&
        (!Number.isInteger(cost) || cost < 0 || cost > Limits.costCents)
    )
        return "Enter the cost as an amount, like 49.99.";
    return null;
};

/**
 * Works out each fill-up's economy: the distance since the last full tank over the fuel it took to
 * fill up again, counting any part fills between.
 * @param logs A vehicle's fill-ups, in any order.
 * @returns The fill-ups, highest odometer first.
 */
export const WithEconomy = (logs: FuelLog[]): FuelLogWithEconomy[] => {
    const ordered = [...logs].sort(
        (a, b) => (a.odometer ?? 0) - (b.odometer ?? 0) || (a.id ?? 0) - (b.id ?? 0)
    );
    const result: FuelLogWithEconomy[] = [];
    let lastFull: number | null = null;
    let used = 0;
    for (const log of ordered) {
        const odometer = log.odometer ?? 0;
        used += log.volumeMilli ?? 0;
        let economy: Economy | null = null;
        if (log.fullTank) {
            const distance = lastFull === null ? 0 : odometer - lastFull;
            if (distance > 0) economy = { distance, volumeMilli: used };
            lastFull = odometer;
            used = 0;
        }
        result.push({ ...log, economy });
    }
    return result.reverse();
};

/**
 * The economy over every distance that can be measured.
 * @param logs A vehicle's fill-ups.
 * @returns The total distance and fuel, or null when there aren't two full tanks yet.
 */
export const AverageEconomy = (logs: FuelLog[]): Economy | null => {
    const measured = WithEconomy(logs).flatMap((log) => (log.economy ? [log.economy] : []));
    if (measured.length === 0) return null;
    return {
        distance: measured.reduce((sum, economy) => sum + economy.distance, 0),
        volumeMilli: measured.reduce((sum, economy) => sum + economy.volumeMilli, 0),
    };
};

/**
 * Economy for people: "27.4 mpg", or "8.6 L/100 km".
 * @param economy The distance and fuel.
 * @param unit Miles or kilometres.
 * @returns The economy, or an empty string when there is none.
 */
export const FormatEconomy = (economy: Economy | null, unit: DistanceUnit): string => {
    if (!economy) return "";
    const volume = economy.volumeMilli / 1000;
    return unit === "km"
        ? `${((volume / economy.distance) * 100).toFixed(1)} L/100 km`
        : `${(economy.distance / volume).toFixed(1)} mpg`;
};
