export type DistanceUnit = "mi" | "km";
export type ThemeChoice = "system" | "light" | "dark";

/** The device's preferences; there is one set, kept on the device. */
export type Settings = {
    /** Days after an inspection before a yellow item reminds you. */
    yellowFollowUpDays?: number;
    /** Days after an inspection before a red item reminds you. */
    redFollowUpDays?: number;
    /** Days before a reminder's due date to send the "coming up" notification; 0 for none. */
    reminderLeadDays?: number;
    /** Distance before a reminder's due odometer to count it as due soon. */
    reminderLeadDistance?: number;
    /** Hour of the day (0-23) notifications are sent. */
    notifyHour?: number;
    distanceUnit?: DistanceUnit;
    theme?: ThemeChoice;
    /** Ask for Face ID, a fingerprint or the passcode to open the app. */
    appLock?: boolean;
};
