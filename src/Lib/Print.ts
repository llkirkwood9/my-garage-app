import { Directory, File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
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
        if (Platform.OS === "web") {
            await PrintInBrowser(html, title);
            return;
        }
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
        await new File(uri).move(file);
        await Sharing.shareAsync(file.uri, {
            mimeType: "application/pdf",
            UTI: "com.adobe.pdf",
            dialogTitle: title,
        });
    } catch (error) {
        // Closing the print dialog without printing rejects on iOS ("Printing did not complete");
        // only report real failures.
        if (/cancel|did not complete/i.test(String(error))) return;
        console.error("Printing failed", error);
        Toast.Error("The report couldn't be made. Try again.");
    }
};

/**
 * Prints a page in the browser from a hidden frame, so the report prints rather than the app.
 * The browser's print dialog also offers Save as PDF, which stands in for sharing a PDF.
 * @param html The page.
 * @param title The document title, which browsers suggest as the PDF's name.
 */
const PrintInBrowser = async (html: string, title: string): Promise<void> => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    Object.assign(frame.style, { position: "fixed", width: "0", height: "0", border: "0" });
    document.body.appendChild(frame);
    try {
        const page = frame.contentDocument!;
        page.open();
        page.write(html);
        page.close();
        page.title = title;
        // Photos are data URIs, but still decode before they can print.
        await Promise.all(
            Array.from(page.images).map((image) =>
                image.complete
                    ? Promise.resolve()
                    : new Promise((done) => {
                          image.onload = done;
                          image.onerror = done;
                      })
            )
        );
        frame.contentWindow!.focus();
        frame.contentWindow!.print();
    } finally {
        // print() blocks until the dialog closes in most browsers; leave a moment for the rest.
        setTimeout(() => frame.remove(), 1000);
    }
};
