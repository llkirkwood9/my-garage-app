import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { Toast } from "./Toast";

/**
 * Saves a file from the browser.
 * @param blob The file.
 * @param name Its name.
 */
export const Download = (blob: Blob, name: string): void => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

/**
 * Opens the share sheet for a CSV file; a browser downloads it.
 * @param csv The file's contents.
 * @param title Its name, without extension.
 */
export const ShareCsv = async (csv: string, title: string): Promise<void> => {
    const name = `${title.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "") || "export"}.csv`;
    try {
        if (Platform.OS === "web") {
            Download(new Blob([csv], { type: "text/csv" }), name);
            return;
        }
        if (!(await Sharing.isAvailableAsync())) {
            Toast.Warning("Sharing isn't available on this device.");
            return;
        }
        // One folder in the cache, emptied each time so old exports don't pile up.
        const folder = new Directory(Paths.cache, "Exports");
        if (folder.exists) folder.delete();
        folder.create({ intermediates: true });
        const file = new File(folder, name);
        file.create();
        await file.write(csv);
        await Sharing.shareAsync(file.uri, {
            mimeType: "text/csv",
            UTI: "public.comma-separated-values-text",
            dialogTitle: title,
        });
    } catch (error) {
        console.error("Exporting failed", error);
        Toast.Error("The file couldn't be made. Try again.");
    }
};
