import { Directory, File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Toast } from "./Toast";

/** What to do with a printed page. */
export type PrintAction = "print" | "share";

/**
 * Sends a page to the system print dialog (AirPrint on iOS, the print service on Android), or
 * makes it a PDF and opens the share sheet, where it can be saved to Files, mailed or messaged.
 * @param html The page.
 * @param title The PDF's file name, without extension.
 * @param action Print it, or share a PDF.
 */
export const PrintPage = async (
    html: string,
    title: string,
    action: PrintAction
): Promise<void> => {
    try {
        if (action === "print") {
            await Print.printAsync({ html });
            return;
        }

        if (!(await Sharing.isAvailableAsync())) {
            Toast.Warning("Sharing isn't available on this device.");
            return;
        }
        const { uri } = await Print.printToFileAsync({ html });
        // One folder of PDFs in the cache, emptied each time so old ones don't pile up.
        const folder = new Directory(Paths.cache, "Reports");
        if (folder.exists) folder.delete();
        folder.create({ intermediates: true });
        const name = title.replace(/[^a-z0-9-]+/gi, "-").replace(/^-|-$/g, "") || "report";
        const file = new File(folder, `${name}.pdf`);
        new File(uri).move(file);
        await Sharing.shareAsync(file.uri, {
            mimeType: "application/pdf",
            UTI: "com.adobe.pdf",
            dialogTitle: title,
        });
    } catch (error) {
        // Closing the print dialog without printing rejects on iOS; only report real failures.
        const message = String(error);
        if (/cancel/i.test(message)) return;
        console.error("Printing failed", error);
        Toast.Error("The report couldn't be made. Try again.");
    }
};
