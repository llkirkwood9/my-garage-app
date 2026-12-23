/** Something a search can find. */
export type SearchItem = {
    key: string;
    kind:
        | "Vehicle"
        | "Maintenance"
        | "Reminder"
        | "Inspection"
        | "Document"
        | "Spec"
        | "Expense"
        | "Trip"
        | "Tires";
    title: string;
    vehicleName: string;
    /** yyyy-mm-dd. */
    date: string | null;
    /** Everything it can be found by, in lower case. */
    text: string;
    /** The screen it opens. */
    url: string;
};

/** More results than this say to type more. */
export const MAX_RESULTS = 50;

/**
 * The items holding every word of a search.
 * @param items The items.
 * @param search What was typed; blank finds nothing.
 * @returns The first matches.
 */
export const SearchItems = (items: SearchItem[], search: string): SearchItem[] => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length === 0) return [];
    return items
        .filter((item) => words.every((word) => item.text.includes(word)))
        .slice(0, MAX_RESULTS);
};
