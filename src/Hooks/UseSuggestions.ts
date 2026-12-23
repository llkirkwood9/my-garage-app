import { useEffect, useState } from "react";
import { GetSuggestions } from "../Services/MaintenanceServices";
import type { MaintenanceSuggestions } from "../Services/MaintenanceServices";

/**
 * The services and shops used before, to offer while typing.
 * @returns The suggestions; empty until they are read.
 */
export const useSuggestions = (): MaintenanceSuggestions => {
    const [suggestions, setSuggestions] = useState<MaintenanceSuggestions>({
        services: [],
        shops: [],
    });

    useEffect(() => {
        GetSuggestions().then(setSuggestions);
    }, []);

    return suggestions;
};
