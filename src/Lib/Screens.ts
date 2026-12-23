import type { Href } from "expo-router";

/** Every screen's title, as the tab bar and headers show it. */
export const Screens = {
    garage: { title: "Garage" },
    reminders: { title: "Reminders" },
    settings: { title: "Settings" },
    vehicle: { title: "Vehicle" },
    maintenance: { title: "Maintenance" },
    inspection: { title: "Inspection" },
    fuel: { title: "Fuel" },
    costs: { title: "Costs" },
    documents: { title: "Documents" },
    specs: { title: "Specs & parts" },
    schedule: { title: "Service schedule" },
    archive: { title: "Archive vehicle" },
    tires: { title: "Tires" },
    trips: { title: "Trips" },
    recalls: { title: "Recalls" },
    search: { title: "Search" },
};

/** What can be started by holding down the app's icon. */
export type QuickAction = "fuel" | "maintenance" | "odometer";

/** The id used in a link for a record that hasn't been saved yet. */
export const NEW_ID = "new";

/** Paths to every screen, so links are written once. */
export const Links = {
    garage: "/garage",
    reminders: "/reminders",
    settings: "/settings",
    search: "/search",
    /**
     * A vehicle's page.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    vehicle: (vehicleId: number) => `/vehicles/${vehicleId}`,
    /**
     * A maintenance record, or a new one.
     * @param vehicleId The vehicle.
     * @param recordId The record, or NEW_ID.
     * @returns The path.
     */
    maintenance: (vehicleId: number, recordId: number | typeof NEW_ID) =>
        `/vehicles/${vehicleId}/maintenance/${recordId}`,
    /**
     * An inspection, or a new one.
     * @param vehicleId The vehicle.
     * @param inspectionId The inspection, or NEW_ID.
     * @returns The path.
     */
    inspection: (vehicleId: number, inspectionId: number | typeof NEW_ID) =>
        `/vehicles/${vehicleId}/inspections/${inspectionId}`,
    /**
     * A vehicle's fuel log.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    fuel: (vehicleId: number) => `/vehicles/${vehicleId}/fuel`,
    /**
     * What a vehicle has cost.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    costs: (vehicleId: number) => `/vehicles/${vehicleId}/costs`,
    /**
     * A vehicle's documents.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    documents: (vehicleId: number) => `/vehicles/${vehicleId}/documents`,
    /**
     * A document, or a new one.
     * @param vehicleId The vehicle.
     * @param documentId The document, or NEW_ID.
     * @returns The path.
     */
    document: (vehicleId: number, documentId: number | typeof NEW_ID) =>
        `/vehicles/${vehicleId}/documents/${documentId}`,
    /**
     * A vehicle's specs and part numbers.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    specs: (vehicleId: number) => `/vehicles/${vehicleId}/specs`,
    /**
     * Common services to add as reminders.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    schedule: (vehicleId: number) => `/vehicles/${vehicleId}/schedule`,
    /**
     * Archiving a vehicle, with its sale details.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    archive: (vehicleId: number) => `/vehicles/${vehicleId}/archive`,
    /**
     * A vehicle's tire log.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    tires: (vehicleId: number) => `/vehicles/${vehicleId}/tires`,
    /**
     * A vehicle's trips.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    trips: (vehicleId: number) => `/vehicles/${vehicleId}/trips`,
    /**
     * Safety recalls for a vehicle's model.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    recalls: (vehicleId: number) => `/vehicles/${vehicleId}/recalls`,
    /**
     * A vehicle's fuel log, with a new fill-up open.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    logFuel: (vehicleId: number) => `/vehicles/${vehicleId}/fuel?log=1`,
    /**
     * A vehicle's page, asking for its odometer.
     * @param vehicleId The vehicle.
     * @returns The path.
     */
    updateOdometer: (vehicleId: number) => `/vehicles/${vehicleId}?odometer=1`,
    /**
     * A vehicle's page, marking a reminder done.
     * @param vehicleId The vehicle.
     * @param reminderId The reminder.
     * @returns The path.
     */
    completeReminder: (vehicleId: number, reminderId: number) =>
        `/vehicles/${vehicleId}?done=${reminderId}`,
    /**
     * Picks the vehicle for something started from the app's icon.
     * @param action What to do.
     * @returns The path.
     */
    quick: (action: QuickAction) => `/quick/${action}`,
    /**
     * A new maintenance record for fixing a yellow or red inspection item.
     * @param vehicleId The vehicle.
     * @param itemId The inspection item.
     * @returns The path.
     */
    logRepair: (vehicleId: number, itemId: number) =>
        `/vehicles/${vehicleId}/maintenance/${NEW_ID}?item=${itemId}`,
};

/**
 * Reads a numeric route id.
 * @param value The route parameter.
 * @returns The id, or null for "new" or anything not a number.
 */
export const RouteId = (value: string | string[] | undefined): number | null => {
    const text = Array.isArray(value) ? value[0] : value;
    const id = Number(text);
    return text && Number.isInteger(id) && id > 0 ? id : null;
};

/**
 * A path as the router's link type; paths built above are checked by the route stubs.
 * @param path A path from Links.
 * @returns The same path.
 */
export const AsHref = (path: string): Href => path as Href;
