import type { Spec } from "../Models/Spec";

/** The specs every vehicle's list starts with. */
export const COMMON_SPECS = [
    "Engine oil",
    "Oil capacity",
    "Oil filter",
    "Engine air filter",
    "Cabin air filter",
    "Tire size",
    "Front tire pressure",
    "Rear tire pressure",
    "Lug nut torque",
    "Battery",
    "Wiper blades",
    "Coolant",
    "Brake fluid",
    "Transmission fluid",
    "Headlight bulb",
];

/**
 * The common specs with their saved values, then the user's own.
 * @param saved What is stored.
 * @returns The list to edit.
 */
export const WithCommonSpecs = (saved: Spec[]): Spec[] => [
    ...COMMON_SPECS.map((name) => ({
        name,
        value: saved.find((spec) => spec.name === name)?.value ?? "",
    })),
    ...saved.filter((spec) => !COMMON_SPECS.includes(spec.name)),
];

/**
 * The specs worth storing: common ones that were filled in, and all of the user's own.
 * @param specs The list as edited.
 * @returns The specs to save.
 */
export const FilledSpecs = (specs: Spec[]): Spec[] =>
    specs.filter((spec) => spec.value.trim() !== "" || !COMMON_SPECS.includes(spec.name));
