import type { Inspection, InspectionItem, InspectionStatus } from "../Models/Inspection";
import type { Settings } from "../Models/Settings";
import { AddDays, FromDateValue, Today } from "./Format";
import { Limits } from "./Limits";
import { ValidOdometer } from "./VehicleRules";

/** The standard walk-around a new inspection starts from; items can be added and removed. */
export const INSPECTION_TEMPLATE = [
    "Engine oil level & condition",
    "Coolant level",
    "Brake fluid",
    "Power steering fluid",
    "Transmission fluid",
    "Windshield washer fluid",
    "Battery & terminals",
    "Belts",
    "Hoses",
    "Air filter",
    "Front tires (tread & pressure)",
    "Rear tires (tread & pressure)",
    "Spare tire",
    "Front brakes",
    "Rear brakes",
    "Headlights",
    "Tail & brake lights",
    "Turn signals & hazards",
    "Wiper blades",
    "Windshield & glass",
    "Horn",
    "Suspension & steering",
    "Exhaust",
    "Leaks underneath",
];

/** Each status as people see it, and the colours it is drawn and printed in. */
export const STATUS_LOOKS: Record<
    InspectionStatus,
    { label: string; short: string; className: string; activeClassName: string; hex: string }
> = {
    Green: {
        label: "Good",
        short: "G",
        className: "text-green-700 dark:text-green-400",
        activeClassName: "bg-green-600 dark:bg-green-600",
        hex: "#16a34a",
    },
    Yellow: {
        label: "Watch",
        short: "Y",
        className: "text-amber-600 dark:text-amber-400",
        activeClassName: "bg-amber-500 dark:bg-amber-500",
        hex: "#f59e0b",
    },
    Red: {
        label: "Needs work",
        short: "R",
        className: "text-red-700 dark:text-red-400",
        activeClassName: "bg-red-600 dark:bg-red-600",
        hex: "#dc2626",
    },
    NA: {
        label: "N/A",
        short: "N/A",
        className: "text-zinc-500 dark:text-zinc-400",
        activeClassName: "bg-zinc-500 dark:bg-zinc-500",
        hex: "#71717a",
    },
};

/** The statuses in the order the picker shows them. */
export const STATUSES: InspectionStatus[] = ["Green", "Yellow", "Red", "NA"];

/**
 * Whether a status needs a follow-up reminder.
 * @param status The status.
 * @returns True for yellow and red.
 */
export const IsFlagged = (status?: InspectionStatus): boolean =>
    status === "Yellow" || status === "Red";

/**
 * How many days after the inspection an item reminds you: its own number, else the setting for
 * its colour.
 * @param item The item.
 * @param settings The default days for yellow and red.
 * @returns Days, or null when the item doesn't need a follow-up.
 */
export const FollowUpDaysFor = (
    item: InspectionItem,
    settings: Required<Settings>
): number | null => {
    if (!IsFlagged(item.status)) return null;
    if (item.followUpDays) return item.followUpDays;
    return item.status === "Red" ? settings.redFollowUpDays : settings.yellowFollowUpDays;
};

/**
 * Fills in each item's follow-up date from the inspection date, and clears it (and any resolved
 * mark) for items no longer yellow or red.
 * @param inspection The inspection with its items.
 * @param settings The default days for yellow and red.
 * @returns The items, ready to save.
 */
export const WithFollowUps = (
    inspection: Inspection,
    settings: Required<Settings>
): InspectionItem[] =>
    (inspection.items ?? []).map((item, index) => {
        const days = FollowUpDaysFor(item, settings);
        return {
            ...item,
            sortOrder: index,
            followUpDate:
                days === null || !inspection.inspectionDate
                    ? null
                    : AddDays(inspection.inspectionDate, days),
            resolvedAt: days === null ? null : (item.resolvedAt ?? null),
        };
    });

/**
 * Counts an inspection's items by colour.
 * @param items The items.
 * @returns The count of each status.
 */
export const CountStatuses = (items: InspectionItem[]): Record<InspectionStatus, number> => {
    const counts: Record<InspectionStatus, number> = { Green: 0, Yellow: 0, Red: 0, NA: 0 };
    items.forEach((item) => counts[item.status ?? "NA"]++);
    return counts;
};

/**
 * Builds the items a new inspection starts with.
 * @returns The template's items, all N/A until checked.
 */
export const TemplateItems = (): InspectionItem[] =>
    INSPECTION_TEMPLATE.map((name, index) => ({
        name,
        status: "NA",
        notes: "",
        sortOrder: index,
        attachments: [],
    }));

/**
 * Checks an inspection before it is saved.
 * @param inspection The inspection with its items.
 * @returns The problem, or null when it is fine.
 */
export const ValidateInspection = (inspection: Inspection): string | null => {
    if (!FromDateValue(inspection.inspectionDate)) return "Pick the inspection date.";
    if ((inspection.inspectionDate ?? "") > Today())
        return "The inspection date can't be in the future.";
    if (
        inspection.odometer !== null &&
        inspection.odometer !== undefined &&
        !ValidOdometer(inspection.odometer)
    )
        return "Enter the odometer as a whole number.";
    if ((inspection.inspector ?? "").length > Limits.inspector)
        return "The inspector's name is too long.";
    if ((inspection.notes ?? "").length > Limits.notes) return "The notes are too long.";
    const items = inspection.items ?? [];
    if (items.length === 0) return "Add at least one item to inspect.";
    for (const item of items) {
        if (!item.name?.trim()) return "Every item needs a name.";
        if (item.name.length > Limits.itemName)
            return `"${item.name.slice(0, 20)}..." is too long a name.`;
        if ((item.notes ?? "").length > Limits.notes)
            return `The notes on ${item.name} are too long.`;
        const days = item.followUpDays;
        if (
            days !== null &&
            days !== undefined &&
            (!Number.isInteger(days) || days < 1 || days > Limits.days)
        )
            return `The follow-up on ${item.name} must be 1 to ${Limits.days} days.`;
        if ((item.attachments ?? []).length > Limits.attachments)
            return `${item.name} can have at most ${Limits.attachments} attachments.`;
    }
    return null;
};
