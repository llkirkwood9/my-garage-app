import type { Vehicle } from "../Models/Vehicle";

/**
 * The US road safety agency's public lookups: the only thing the app uses the internet for, and
 * only when a button is pressed. A VIN lookup sends the VIN; a recall check sends the year, make
 * and model.
 */

const TIMEOUT_MS = 15_000;

/** Something wrong with a lookup, worded for the user. */
export class LookupProblem extends Error {}

export type Recall = {
    /** The agency's campaign number. */
    campaign: string;
    component: string;
    summary: string;
    consequence: string;
    remedy: string;
    /** The agency says not to drive it until it's fixed. */
    parkIt: boolean;
};

/**
 * Fetches JSON, giving up after a while.
 * @param url The address.
 * @returns The parsed answer.
 */
const FetchJson = async <T>(url: string): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`The service answered ${response.status}.`);
        return (await response.json()) as T;
    } catch (error) {
        console.warn("Lookup failed", error);
        throw new LookupProblem("Couldn't reach the lookup service. Check your connection.");
    } finally {
        clearTimeout(timer);
    }
};

/**
 * Finds a VIN in scanned or typed text. Barcodes can put a letter before it, and VINs never use
 * I, O or Q.
 * @param text The text.
 * @returns The VIN, or null when there isn't one.
 */
export const FindVin = (text: string): string | null => {
    const cleaned = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
    return /[A-HJ-NPR-Z0-9]{17}/.exec(cleaned)?.[0] ?? null;
};

/**
 * A make the way people write it: "FORD" becomes "Ford"; "BMW" and "GMC" stay.
 * @param make The agency's spelling.
 * @returns The make.
 */
const TidyMake = (make: string): string =>
    make.length <= 3
        ? make
        : make.toLowerCase().replace(/(^|[\s-])[a-z]/g, (letter) => letter.toUpperCase());

/**
 * Looks up what a VIN says about the vehicle.
 * @param typed The VIN.
 * @returns The year, make, model and trim, each only if known.
 */
export const DecodeVin = async (
    typed: string
): Promise<Pick<Vehicle, "year" | "make" | "model" | "trim">> => {
    const vin = FindVin(typed);
    if (!vin || typed.trim().length !== 17) throw new LookupProblem("Enter all 17 characters.");
    const answer = await FetchJson<{ Results?: Record<string, string>[] }>(
        `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${vin}?format=json`
    );
    const found = answer.Results?.[0];
    if (!found?.Make) throw new LookupProblem("Nothing was found for that VIN.");
    return {
        year: Number(found.ModelYear) || undefined,
        make: TidyMake(found.Make),
        model: found.Model || undefined,
        trim: found.Trim || undefined,
    };
};

/**
 * Looks up the recalls for a model.
 * @param vehicle The year, make and model.
 * @returns The recalls, newest first.
 */
export const FindRecalls = async (
    vehicle: Pick<Vehicle, "year" | "make" | "model">
): Promise<Recall[]> => {
    const query = [
        ["make", vehicle.make],
        ["model", vehicle.model],
        ["modelYear", vehicle.year],
    ]
        .map(([name, value]) => `${name}=${encodeURIComponent(String(value).trim())}`)
        .join("&");
    const answer = await FetchJson<{ results?: Record<string, string | boolean>[] }>(
        `https://api.nhtsa.gov/recalls/recallsByVehicle?${query}`
    );
    const text = (value?: string | boolean) => String(value ?? "").trim();
    return (answer.results ?? [])
        .map((recall) => ({
            campaign: text(recall.NHTSACampaignNumber),
            component: text(recall.Component),
            summary: text(recall.Summary),
            consequence: text(recall.Consequence),
            remedy: text(recall.Remedy),
            parkIt: recall.parkIt === true,
        }))
        .filter((recall) => recall.campaign)
        .sort((a, b) => b.campaign.localeCompare(a.campaign));
};
