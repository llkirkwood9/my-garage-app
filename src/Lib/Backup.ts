import { Directory, File, FileMode, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { Settings } from "../Models/Settings";
import { PhotoBytes, PhotoSize } from "./Photos";

/*
 * The backup file: a 32-byte header ("WRENCHKEEPER1", then the length of the JSON), the JSON (every
 * table, the settings, and each photo's name and size), then the photos one after another. A phone
 * reads and writes photos one at a time, so a big garage doesn't have to fit in memory.
 */
const MAGIC = "WRENCHKEEPER1";
const HEADER_BYTES = 32;

/** Backups made when the app was called My Garage start with MYGARAGE1 and still restore. */
const HEADER = /^(?:WRENCHKEEPER1|MYGARAGE1) (\d+) *\n$/;

/** A photo's name as the app makes them; anything else could point outside the photo folder. */
const PHOTO_NAME = /^[\w-]+\.jpg$/;

const web = Platform.OS === "web";

export type BackupRow = Record<string, string | number | null>;

type PhotoEntry = { name: string; size: number };

/** What a backup holds besides the photos themselves. */
export type BackupData = {
    /** The schema it was made with. */
    version: number;
    /** The day it was made, yyyy-mm-dd. */
    date: string;
    tables: Record<string, BackupRow[]>;
    settings: Settings;
};

/** A picked backup, checked and ready to restore. */
export type OpenBackup = {
    data: BackupData;
    vehicleCount: number;
    /** Hands over each photo in turn. */
    eachPhoto: (
        keep: (name: string, bytes: Uint8Array<ArrayBuffer>) => Promise<void>
    ) => Promise<void>;
    close: () => void;
};

/** Something wrong with the picked file, worded for the user. */
export class BackupProblem extends Error {}

/** A picked file, on a phone or in a browser. */
type Source = {
    size: number;
    read: (offset: number, length: number) => Promise<Uint8Array<ArrayBuffer>>;
    close: () => void;
};

//*** MAKING ***//

/**
 * Writes a backup and opens the share sheet to save or send it; a browser downloads it.
 * @param data Everything but the photos.
 * @param photoNames The photos the data refers to.
 * @param title The file's name, without extension.
 * @returns False when the device can't share files.
 */
export const ShareBackup = async (
    data: BackupData,
    photoNames: string[],
    title: string
): Promise<boolean> => {
    if (!web && !(await Sharing.isAvailableAsync())) return false;

    const photos: PhotoEntry[] = [];
    for (const name of photoNames) {
        const size = await PhotoSize(name);
        if (size > 0 && PHOTO_NAME.test(name)) photos.push({ name, size });
    }
    const encoder = new TextEncoder();
    const json = encoder.encode(JSON.stringify({ ...data, photos }));
    const header = encoder.encode(`${`${MAGIC} ${json.length}`.padEnd(HEADER_BYTES - 1)}\n`);

    if (web) {
        const parts: BlobPart[] = [header, json];
        for (const photo of photos) parts.push(await PhotoBytes(photo.name));
        Download(new Blob(parts), `${title}.wrenchkeeper`);
        return true;
    }

    // One folder in the cache, emptied each time so old backups don't pile up.
    const folder = new Directory(Paths.cache, "Backups");
    if (folder.exists) folder.delete();
    folder.create({ intermediates: true });
    const file = new File(folder, `${title}.wrenchkeeper`);
    file.create();
    const handle = file.open(FileMode.WriteOnly);
    try {
        await handle.writeBytes(header);
        await handle.writeBytes(json);
        for (const photo of photos) await handle.writeBytes(await PhotoBytes(photo.name));
    } finally {
        handle.close();
    }
    await Sharing.shareAsync(file.uri, {
        mimeType: "application/octet-stream",
        UTI: "public.data",
        dialogTitle: title,
    });
    return true;
};

/**
 * Saves a file from the browser.
 * @param blob The file.
 * @param name Its name.
 */
const Download = (blob: Blob, name: string): void => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

//*** OPENING ***//

/**
 * Lets the user pick a file and checks that it is a whole backup. Throws BackupProblem when it
 * isn't one.
 * @returns The backup, or null when nothing was picked.
 */
export const OpenPickedBackup = async (): Promise<OpenBackup | null> => {
    const source = await (web ? PickInBrowser() : PickOnPhone());
    if (!source) return null;
    try {
        return await ReadBackup(source);
    } catch (error) {
        source.close();
        throw error;
    }
};

/**
 * Reads and checks a backup's header and data.
 * @param source The file.
 * @returns The backup.
 */
const ReadBackup = async (source: Source): Promise<OpenBackup> => {
    const decoder = new TextDecoder();
    const header = HEADER.exec(decoder.decode(await source.read(0, HEADER_BYTES)));
    if (!header) throw new BackupProblem("That isn't a Wrenchkeeper backup.");
    const photosAt = HEADER_BYTES + Number(header[1]);
    if (photosAt > source.size) throw new BackupProblem("That backup is incomplete.");

    let data: BackupData & { photos: PhotoEntry[] };
    try {
        const json = await source.read(HEADER_BYTES, photosAt - HEADER_BYTES);
        data = JSON.parse(decoder.decode(json));
    } catch {
        throw new BackupProblem("That backup is damaged.");
    }
    const sound =
        Number.isInteger(data?.version) &&
        Array.isArray(data.tables?.Vehicles) &&
        Object.values(data.tables).every(Array.isArray) &&
        Array.isArray(data.photos) &&
        data.photos.every(
            (photo) =>
                PHOTO_NAME.test(photo?.name) && Number.isInteger(photo.size) && photo.size > 0
        );
    if (!sound) throw new BackupProblem("That backup is damaged.");
    if (photosAt + data.photos.reduce((sum, photo) => sum + photo.size, 0) !== source.size)
        throw new BackupProblem("That backup is incomplete.");

    return {
        data,
        vehicleCount: data.tables.Vehicles.length,
        eachPhoto: async (keep) => {
            let offset = photosAt;
            for (const photo of data.photos) {
                const bytes = await source.read(offset, photo.size);
                if (bytes.length !== photo.size)
                    throw new BackupProblem("That backup is incomplete.");
                await keep(photo.name, bytes);
                offset += photo.size;
            }
        },
        close: source.close,
    };
};

/**
 * Picks a file with the phone's file picker.
 * @returns The file, or null when cancelled.
 */
const PickOnPhone = async (): Promise<Source | null> => {
    const picked = await File.pickFileAsync({});
    if (picked.canceled) return null;
    const handle = picked.result.open(FileMode.ReadOnly);
    return {
        size: handle.size ?? 0,
        read: async (offset, length) => {
            handle.offset = offset;
            return handle.readBytes(length);
        },
        close: () => handle.close(),
    };
};

/**
 * Picks a file with the browser's file picker.
 * @returns The file, or null when cancelled.
 */
const PickInBrowser = (): Promise<Source | null> =>
    new Promise((resolve) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".wrenchkeeper,.mygarage";
        input.oncancel = () => resolve(null);
        input.onchange = () => {
            const file = input.files?.[0];
            if (!file) {
                resolve(null);
                return;
            }
            resolve({
                size: file.size,
                read: async (offset, length) =>
                    new Uint8Array(await file.slice(offset, offset + length).arrayBuffer()),
                close: () => undefined,
            });
        };
        input.click();
    });
