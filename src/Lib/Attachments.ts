import * as DocumentPicker from "expo-document-picker";
import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { Attachment } from "../Models/Attachment";
import { IsPicture, KeptExtension, MimeTypeOf, PICKABLE_TYPES } from "./FileTypes";
import { Limits } from "./Limits";
import { AddPhotos, KeepFile, KeepPhoto, PhotoUri } from "./Photos";
import type { PhotoSource } from "./Photos";
import { Toast } from "./Toast";

/** Where a new attachment comes from: a photo, or the file picker. */
export type AttachmentSource = PhotoSource | "files";

//*** ADDING ***//

/**
 * Adds photos or files, and keeps copies of them in the app.
 * @param source Camera, photo library or files.
 * @param limit How many more may be added.
 * @returns The new attachments; empty when cancelled or refused.
 */
export const AddAttachments = async (
    source: AttachmentSource,
    limit: number
): Promise<Attachment[]> => {
    if (source === "files") return PickFiles(limit);
    return (await AddPhotos(source, limit)).map((fileName) => ToNew(fileName));
};

/**
 * An attachment that isn't saved yet.
 * @param fileName The kept file's name.
 * @param name What the user calls it; photos have no name.
 * @returns The attachment.
 */
const ToNew = (fileName: string, name = ""): Attachment => ({
    fileName,
    name,
    uri: PhotoUri(fileName),
});

/**
 * Opens the file picker and keeps what was picked. Pictures are kept as photos. A file that can't
 * be added is reported, and the rest still are.
 * @param limit How many more may be added.
 * @returns The new attachments.
 */
const PickFiles = async (limit: number): Promise<Attachment[]> => {
    const added: Attachment[] = [];
    let assets: DocumentPicker.DocumentPickerAsset[];
    try {
        const result = await DocumentPicker.getDocumentAsync({
            type: PICKABLE_TYPES,
            multiple: true,
            base64: false,
        });
        if (result.canceled) return added;
        assets = result.assets;
    } catch (error) {
        console.error("Picking a file failed", error);
        Toast.Error("The file couldn't be added. Try again.");
        return added;
    }

    if (assets.length > limit) Toast.Warning(`Only ${limit} more can be added.`);
    for (const asset of assets.slice(0, limit)) {
        try {
            if (IsPicture(asset.name, asset.mimeType)) {
                added.push(ToNew(await KeepPhoto(asset.uri)));
                continue;
            }
            const extension = KeptExtension(asset.name, asset.mimeType);
            const size = asset.size ?? (Platform.OS === "web" ? 0 : new File(asset.uri).size);
            if (!extension) Toast.Warning(`${asset.name} isn't a supported type.`);
            else if (size === 0) Toast.Warning(`${asset.name} is empty.`);
            else if (size > Limits.fileBytes)
                Toast.Warning(`${asset.name} is over ${Limits.fileBytes / 1024 / 1024} MB.`);
            else added.push(ToNew(await KeepFile(asset.uri, extension), asset.name));
        } catch (error) {
            console.error("Adding a file failed", error);
            Toast.Error(`${asset.name} couldn't be added.`);
        }
    }
    return added;
};

//*** OPENING ***//

/**
 * Opens an attached file: in the phone's own viewer, or the share sheet when it has none for that
 * type. A browser shows PDFs and text in a new tab, and downloads the rest.
 * @param attachment The file.
 */
export const OpenAttachment = async (attachment: Attachment): Promise<void> => {
    const { fileName, uri } = attachment;
    if (!fileName || !uri) {
        Toast.Error("That file is missing.");
        return;
    }
    const name = attachment.name || fileName;
    const mimeType = MimeTypeOf(fileName);
    if (Platform.OS === "web") {
        OpenInBrowser(uri, name, mimeType);
        return;
    }

    const file = new File(uri);
    if (!file.exists) {
        Toast.Error("That file is missing.");
        return;
    }
    try {
        await file.preview({ title: name, mimeType });
        return;
    } catch (error) {
        console.warn("No viewer for the file, sharing it instead", error);
    }
    try {
        // Shared under its own name. One folder, emptied each time so copies don't pile up.
        const folder = new Directory(Paths.cache, "Shared");
        if (folder.exists) folder.delete();
        folder.create({ intermediates: true });
        const copy = new File(folder, name.replace(/[^\w .()-]+/g, "-"));
        await file.copy(copy);
        await Sharing.shareAsync(copy.uri, { mimeType, dialogTitle: name });
    } catch (error) {
        console.error("Opening a file failed", error);
        Toast.Error("The file couldn't be opened.");
    }
};

/**
 * Opens or downloads a file in the browser.
 * @param uri The file's object URL.
 * @param name Its name.
 * @param mimeType Its type.
 */
const OpenInBrowser = (uri: string, name: string, mimeType: string): void => {
    const link = document.createElement("a");
    link.href = uri;
    if (mimeType === "application/pdf" || mimeType === "text/plain") {
        link.target = "_blank";
        link.rel = "noopener";
    } else {
        link.download = name;
    }
    link.click();
};
