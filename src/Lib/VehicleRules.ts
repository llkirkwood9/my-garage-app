import type { Vehicle } from "../Models/Vehicle";
import { FormatCurrency, FormatShortDate, FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";

/**
 * What a vehicle is called on screen and in print: its own name, else "2019 Toyota Tacoma".
 * @param vehicle The vehicle.
 * @returns Its display name.
 */
export const VehicleName = (vehicle?: Vehicle | null): string => {
    if (!vehicle) return "";
    if (vehicle.name?.trim()) return vehicle.name.trim();
    return VehicleDescription(vehicle) || "Vehicle";
};

/**
 * Year, make, model and trim: "2019 Toyota Tacoma TRD".
 * @param vehicle The vehicle.
 * @returns The description, or empty when none of it is filled in.
 */
export const VehicleDescription = (vehicle: Vehicle): string =>
    [vehicle.year, vehicle.make, vehicle.model, vehicle.trim]
        .filter((part) => part !== null && part !== undefined && String(part).trim() !== "")
        .join(" ");

/**
 * Checks a vehicle before it is saved.
 * @param vehicle The vehicle.
 * @returns The problem, or null when it is fine.
 */
export const ValidateVehicle = (vehicle: Vehicle): string | null => {
    if (!vehicle.name?.trim() && !vehicle.make?.trim() && !vehicle.model?.trim())
        return "Give the vehicle a name, or its make and model.";
    const year = vehicle.year;
    const nextYear = new Date().getFullYear() + 2;
    if (
        year !== null &&
        year !== undefined &&
        (!Number.isInteger(year) || year < 1886 || year > nextYear)
    )
        return `Enter a year between 1886 and ${nextYear}.`;
    if (
        vehicle.odometer !== null &&
        vehicle.odometer !== undefined &&
        !ValidOdometer(vehicle.odometer)
    )
        return "Enter the odometer as a whole number.";
    if ((vehicle.name ?? "").length > Limits.name) return "The name is too long.";
    if ((vehicle.vin ?? "").length > Limits.vin) return "A VIN is at most 17 characters.";
    if ((vehicle.notes ?? "").length > Limits.notes) return "The notes are too long.";
    return null;
};

/**
 * Checks a vehicle's sale details before it is archived.
 * @param sale The date, price and reading.
 * @param odometer The vehicle's odometer, which the reading can't be below.
 * @returns The problem, or null when they are fine.
 */
export const ValidateSale = (
    sale: { saleDate: string; salePriceCents: number | null; odometer: number | null },
    odometer?: number | null
): string | null => {
    if (!FromDateValue(sale.saleDate)) return "Pick a valid sale date.";
    if (sale.saleDate > Today()) return "The sale date can't be in the future.";
    if (
        sale.salePriceCents !== null &&
        !(sale.salePriceCents >= 0 && sale.salePriceCents <= Limits.costCents)
    )
        return "Enter the price as an amount, like 8500.00.";
    if (sale.odometer !== null && !ValidOdometer(sale.odometer))
        return "Enter the odometer as a whole number.";
    if (sale.odometer !== null && sale.odometer < (odometer ?? 0))
        return "The odometer is lower than the last reading.";
    return null;
};

/**
 * What became of an archived vehicle: "Sold Dec 22, 2026 for $8,500.00".
 * @param vehicle The vehicle.
 * @returns The text.
 */
export const ArchiveText = (vehicle: Vehicle): string => {
    if (!vehicle.saleDate) return `Archived ${FormatShortDate(vehicle.archivedAt)}`;
    const price = FormatCurrency(vehicle.salePriceCents);
    return `Sold ${FormatShortDate(vehicle.saleDate)}${price && ` for ${price}`}`;
};

/**
 * Whether an odometer reading can be stored.
 * @param value The reading.
 * @returns True for a whole number in range.
 */
export const ValidOdometer = (value: number): boolean =>
    Number.isInteger(value) && value >= 0 && value <= Limits.odometer;
