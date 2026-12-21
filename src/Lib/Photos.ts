import { Directory, File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Linking, Alert, Platform } from "react-native";
import { MimeTypeOf } from "./FileTypes";
import { Toast } from "./Toast";
import {
    DeleteWebPhoto,
    LoadWebPhotos,
    SaveWebPhoto,
    WebPhotoNames,
    WebPhotoUri,
} from "./WebPhotoStore";

/** In a browser there is no app folder; photos are kept in IndexedDB (WebPhotoStore). */
const web = Platform.OS === "web";

/** Longest side a kept photo is scaled down to: sharp enough to read a receipt, small to print. */
const MAX_SIDE = 1600;

/**
 * The folder photos are kept in. Only the file name is stored in the database, because iOS moves
 * the app's folder when the app is updated and a stored full path would stop working.
 * @returns The folder, created if missing.
 */
const PhotoFolder = (): Directory => {
    const folder = new Directory(Paths.document, "Photos");
    if (!folder.exists) folder.create({ intermediates: true });
    return folder;
};

/**
 * The file on the device for a stored photo name.
 * @param fileName The name kept in the database.
 * @returns Its uri.
 */
export const PhotoUri = (fileName: string): string =>
    web ? WebPhotoUri(fileName) : new File(PhotoFolder(), fileName).uri;

/** Where a new photo comes from. */
export type PhotoSource = "camera" | "library";

/**
 * Asks for the camera or photo library, explaining where to turn it on when it was refused.
 * @param source Which one.
 * @returns True when the app may use it.
 */
const EnsurePermission = async (source: PhotoSource): Promise<boolean> => {
    // The browser asks for itself when its file or camera picker opens.
    if (web) return true;
    const result =
        source === "camera"
            ? await ImagePicker.requestCameraPermissionsAsync()
            : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (result.granted) return true;
    Alert.alert(
        source === "camera" ? "Camera access is off" : "Photo access is off",
        "Turn it on for Wrenchkeeper in Settings to add photos.",
        [
            { text: "Not now", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
        ]
    );
    return false;
};

/**
 * Scales a picked photo down and keeps a copy in the app's photo folder, so it stays even if it
 * is deleted from the camera roll.
 * @param uri The picked photo.
 * @returns The kept file's name.
 */
export const KeepPhoto = async (uri: string): Promise<string> => {
    let image = await ImageManipulator.manipulate(uri).renderAsync();
    if (Math.max(image.width, image.height) > MAX_SIDE) {
        const side = image.width >= image.height ? { width: MAX_SIDE } : { height: MAX_SIDE };
        image = await ImageManipulator.manipulate(image).resize(side).renderAsync();
    }
    const saved = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
    return KeepFile(saved.uri, "jpg");
};

/**
 * Moves a file into the app's photo folder, where attached files are kept too.
 * @param uri A copy the app may take.
 * @param extension The extension to keep it under.
 * @returns The kept file's name.
 */
export const KeepFile = async (uri: string, extension: string): Promise<string> => {
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    if (web) {
        const bytes = await (await fetch(uri)).arrayBuffer();
        await SaveWebPhoto(name, new Blob([bytes], { type: MimeTypeOf(name) }));
        return name;
    }
    await new File(uri).move(new File(PhotoFolder(), name));
    return name;
};

/**
 * Takes a photo with the camera, or picks some from the library, and keeps them.
 * @param source Camera or library.
 * @param limit How many more photos may be added.
 * @returns The kept files' names; empty when cancelled or refused.
 */
export const AddPhotos = async (source: PhotoSource, limit: number): Promise<string[]> => {
    if (limit <= 0) {
        Toast.Warning("That's as many as one entry can hold.");
        return [];
    }
    if (!(await EnsurePermission(source))) return [];

    try {
        const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 1 };
        const result =
            source === "camera"
                ? await ImagePicker.launchCameraAsync(options)
                : await ImagePicker.launchImageLibraryAsync({
                      ...options,
                      allowsMultipleSelection: true,
                      selectionLimit: limit,
                  });
        if (result.canceled) return [];

        const names: string[] = [];
        for (const asset of result.assets.slice(0, limit)) names.push(await KeepPhoto(asset.uri));
        return names;
    } catch (error) {
        console.error("Adding a photo failed", error);
        Toast.Error("The photo couldn't be added. Try again.");
        return [];
    }
};

/**
 * Deletes kept photos from the device. Missing files are ignored.
 * @param fileNames The names kept in the database.
 */
export const DeletePhotoFiles = (fileNames: string[]): void => {
    for (const name of fileNames) {
        if (web) {
            DeleteWebPhoto(name).catch((error) =>
                console.warn("Deleting a photo failed", name, error)
            );
            continue;
        }
        try {
            const file = new File(PhotoFolder(), name);
            if (file.exists) file.delete();
        } catch (error) {
            console.warn("Deleting a photo failed", name, error);
        }
    }
};

/**
 * Deletes kept photos nothing refers to any more - ones added to an entry that was then never
 * saved. Run at start-up.
 * @param inUse Every photo name the database still refers to.
 */
export const DeleteUnusedPhotos = (inUse: Set<string>): void => {
    if (web) {
        DeletePhotoFiles(WebPhotoNames().filter((name) => !inUse.has(name)));
        return;
    }
    try {
        for (const entry of PhotoFolder().list()) {
            if (entry instanceof File && !inUse.has(entry.name)) entry.delete();
        }
    } catch (error) {
        console.warn("Tidying photos failed", error);
    }
};

/**
 * How big a kept photo is.
 * @param fileName The name kept in the database.
 * @returns Its size in bytes; 0 when it is missing.
 */
export const PhotoSize = async (fileName: string): Promise<number> => {
    if (!web) {
        const file = new File(PhotoFolder(), fileName);
        return file.exists ? file.size : 0;
    }
    return (await PhotoBytes(fileName)).length;
};

/**
 * A kept photo's contents, for a backup.
 * @param fileName The name kept in the database.
 * @returns The bytes; empty when it is missing in a browser.
 */
export const PhotoBytes = async (fileName: string): Promise<Uint8Array<ArrayBuffer>> => {
    if (!web) return new File(PhotoFolder(), fileName).bytes();
    const uri = WebPhotoUri(fileName);
    if (!uri) return new Uint8Array(0);
    return new Uint8Array(await (await fetch(uri)).arrayBuffer());
};

/**
 * Keeps a photo from a backup under its old name. One already here is left alone: names are never
 * reused, so it is the same photo.
 * @param fileName The name the database will refer to.
 * @param bytes The image.
 */
export const RestorePhoto = async (
    fileName: string,
    bytes: Uint8Array<ArrayBuffer>
): Promise<void> => {
    if ((await PhotoSize(fileName)) === bytes.length) return;
    if (web) {
        await SaveWebPhoto(fileName, new Blob([bytes], { type: MimeTypeOf(fileName) }));
        return;
    }
    const file = new File(PhotoFolder(), fileName);
    file.create({ overwrite: true });
    await file.write(bytes);
};

/**
 * Reads a kept photo for embedding in a printed page.
 * @param uri The photo on the device.
 * @returns A data URI, or null when it can't be read.
 */
export const PhotoDataUri = async (uri: string): Promise<string | null> => {
    try {
        if (web) return await BlobDataUri(await (await fetch(uri)).blob());
        return `data:image/jpeg;base64,${await new File(uri).base64()}`;
    } catch {
        return null;
    }
};

/**
 * Reads a browser blob as a data URI.
 * @param blob The image.
 * @returns The data URI.
 */
const BlobDataUri = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
    });

/**
 * Gets kept photos ready to show. Only the browser needs this; run once at start-up, before any
 * screen reads a photo.
 */
export const LoadPhotos = async (): Promise<void> => {
    if (web) await LoadWebPhotos();
};
