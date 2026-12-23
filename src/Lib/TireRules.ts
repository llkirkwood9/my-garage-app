import type { DistanceUnit } from "../Models/Settings";
import type { TireLog, TireLogKind, Wheel, WheelReading } from "../Models/TireLog";
import { FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ValidOdometer } from "./VehicleRules";

export const WHEELS: { wheel: Wheel; label: string }[] = [
    { wheel: "frontLeft", label: "Front left" },
    { wheel: "frontRight", label: "Front right" },
    { wheel: "rearLeft", label: "Rear left" },
    { wheel: "rearRight", label: "Rear right" },
];

export const TIRE_KINDS: Record<TireLogKind, string> = {
    Check: "Check",
    Rotation: "Rotation",
    New: "New tires",
};

/** Tread, in tenths, at which a tire must be replaced and at which it is getting low. */
const TREAD_LIMITS: Record<DistanceUnit, { replace: number; low: number }> = {
    mi: { replace: 20, low: 40 },
    km: { replace: 16, low: 30 },
};

/** Checks closer together than this say too little about wear. */
const MIN_DISTANCE = 500;

/**
 * The tread unit that goes with a distance unit.
 * @param unit Miles or kilometres.
 * @returns "/32 in" or "mm".
 */
export const TreadUnit = (unit: DistanceUnit): string => (unit === "km" ? "mm" : "/32 in");

/**
 * The pressure unit that goes with a distance unit.
 * @param unit Miles or kilometres.
 * @returns "psi" or "kPa".
 */
export const PressureUnit = (unit: DistanceUnit): string => (unit === "km" ? "kPa" : "psi");

/**
 * Reads a typed tread depth ("7", "6.5") as tenths.
 * @param text What was typed.
 * @returns Tenths, null when blank, or NaN when it isn't a depth.
 */
export const ParseTread = (text: string): number | null => {
    const cleaned = text.trim();
    if (!cleaned) return null;
    if (!/^\d{1,2}(\.\d?)?$/.test(cleaned)) return NaN;
    return Math.round(Number(cleaned) * 10);
};

/**
 * Tenths as the text a field starts with: "6.5".
 * @param tread The depth.
 * @returns The text, or empty when there is none.
 */
export const TreadInput = (tread?: number | null): string =>
    tread === null || tread === undefined ? "" : String(tread / 10);

/**
 * A tread depth with its unit: "7/32 in" or "6.5 mm".
 * @param tread The depth.
 * @param unit Miles or kilometres.
 * @returns The depth, or empty when there is none.
 */
export const FormatTread = (tread: number | null | undefined, unit: DistanceUnit): string =>
    tread === null || tread === undefined
        ? ""
        : `${TreadInput(tread)}${unit === "km" ? " " : ""}${TreadUnit(unit)}`;

/**
 * How worn a tread is.
 * @param tread The depth.
 * @param unit Miles or kilometres.
 * @returns Whether to replace it, that it is low, or null when it's fine or unknown.
 */
export const TreadState = (
    tread: number | null | undefined,
    unit: DistanceUnit
): "Replace" | "Low" | null => {
    if (tread === null || tread === undefined) return null;
    if (tread <= TREAD_LIMITS[unit].replace) return "Replace";
    return tread <= TREAD_LIMITS[unit].low ? "Low" : null;
};

/**
 * The thinnest tread of a log that measured all four wheels.
 * @param log The log.
 * @returns The depth, or null when a wheel is missing.
 */
const ThinnestTread = (log: TireLog): number | null => {
    const treads = WHEELS.map(({ wheel }) => log.wheels?.[wheel].tread);
    return treads.some((tread) => tread === null || tread === undefined)
        ? null
        : Math.min(...(treads as number[]));
};

/**
 * Estimates the reading at which the thinnest tire of the current set reaches the replacement
 * limit. The thinnest of the four is followed rather than each wheel, since rotating moves them.
 * @param logs The vehicle's tire logs, in any order.
 * @param unit Miles or kilometres.
 * @returns The odometer reading, or null when there isn't enough to go on.
 */
export const EstimateReplacement = (logs: TireLog[], unit: DistanceUnit): number | null => {
    const ordered = SortLogs(logs).reverse();
    const fitted = ordered.findLastIndex((log) => log.kind === "New");
    const measured = ordered
        .slice(Math.max(fitted, 0))
        .map((log) => ({ odometer: log.odometer, tread: ThinnestTread(log) }))
        .filter(
            (log): log is { odometer: number; tread: number } =>
                typeof log.odometer === "number" && log.tread !== null
        );
    const first = measured[0];
    const last = measured.at(-1);
    if (!first || !last || last.odometer - first.odometer < MIN_DISTANCE) return null;
    const wear = (first.tread - last.tread) / (last.odometer - first.odometer);
    if (wear <= 0) return null;
    const left = Math.max(0, last.tread - TREAD_LIMITS[unit].replace);
    return Math.round(last.odometer + left / wear);
};

/**
 * Tire logs, newest first.
 * @param logs The logs.
 * @returns A sorted copy.
 */
export const SortLogs = (logs: TireLog[]): TireLog[] =>
    [...logs].sort(
        (a, b) =>
            (b.logDate ?? "").localeCompare(a.logDate ?? "") ||
            (b.odometer ?? 0) - (a.odometer ?? 0) ||
            (b.id ?? 0) - (a.id ?? 0)
    );

/**
 * Whether a wheel's number is blank or can be stored.
 * @param value The number.
 * @param highest The highest allowed.
 * @returns True when it's fine.
 */
const Fits = (value: number | null | undefined, highest: number): boolean =>
    value === null ||
    value === undefined ||
    (Number.isInteger(value) && value >= 0 && value <= highest);

/**
 * Checks a tire log before it is saved.
 * @param log The log.
 * @returns The problem, or null when it is fine.
 */
export const ValidateTireLog = (log: TireLog): string | null => {
    if (!FromDateValue(log.logDate)) return "Pick the date.";
    if ((log.logDate ?? "") > Today()) return "The date can't be in the future.";
    if (log.odometer !== null && log.odometer !== undefined && !ValidOdometer(log.odometer))
        return "Enter the odometer as a whole number.";
    const wheels: WheelReading[] = Object.values(log.wheels ?? {});
    if (wheels.some(({ tread }) => !Fits(tread, Limits.tread)))
        return "Enter tread depth as a number, like 7 or 6.5.";
    if (wheels.some(({ pressure }) => !Fits(pressure, Limits.pressure)))
        return "Enter pressure as a whole number.";
    if (log.kind === "Check" && wheels.every((w) => w.tread == null && w.pressure == null))
        return "Enter a tread depth or pressure.";
    if ((log.notes ?? "").length > Limits.notes) return "The notes are too long.";
    return null;
};
