import Constants from "expo-constants";

/**
 * App version, YYYY.MM.<build>, shown in Settings and when the app can't start, so a problem can be
 * reported with it. Set when the app is built (see app.config.js).
 */
export const APP_VERSION = `${Constants.expoConfig?.version ?? ""}`;
