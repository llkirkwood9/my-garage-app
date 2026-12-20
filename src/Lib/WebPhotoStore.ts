/**
 * Kept photos in the browser, where there is no app folder: each photo is a blob in IndexedDB
 * under the same file name the database stores. Every photo is loaded into memory as an object
 * URL at start-up, so PhotoUri can answer synchronously as it does on a phone.
 */

/** The app's first name, kept so that existing photos are still found. */
const DB_NAME = "my-garage-photos";
const STORE = "photos";

const urls = new Map<string, string>();
let opening: Promise<IDBDatabase> | null = null;

/**
 * Opens the photo database, creating it the first time.
 * @returns The open database.
 */
const Open = (): Promise<IDBDatabase> => {
    opening ??= new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(STORE);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
    return opening;
};

/**
 * Runs one request against the photo store and waits for its transaction to finish.
 * @param mode Read only or read-write.
 * @param work Makes the request.
 * @returns The request's result.
 */
const Run = async <T>(
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> => {
    const database = await Open();
    return new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, mode);
        const request = work(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
    });
};

/**
 * Loads every kept photo so their URLs are ready. Run once at start-up.
 */
export const LoadWebPhotos = async (): Promise<void> => {
    const names = (await Run("readonly", (store) => store.getAllKeys())) as string[];
    for (const name of names) {
        if (urls.has(name)) continue;
        const blob = await Run<Blob | undefined>("readonly", (store) => store.get(name));
        if (blob) urls.set(name, URL.createObjectURL(blob));
    }
};

/**
 * The URL a kept photo shows from.
 * @param fileName The name kept in the database.
 * @returns Its URL; empty when it isn't kept.
 */
export const WebPhotoUri = (fileName: string): string => urls.get(fileName) ?? "";

/**
 * Keeps a photo.
 * @param fileName The name to keep it under.
 * @param blob The image.
 */
export const SaveWebPhoto = async (fileName: string, blob: Blob): Promise<void> => {
    await Run("readwrite", (store) => store.put(blob, fileName));
    urls.set(fileName, URL.createObjectURL(blob));
};

/**
 * Deletes a kept photo. A missing one is ignored.
 * @param fileName The name kept in the database.
 */
export const DeleteWebPhoto = async (fileName: string): Promise<void> => {
    const url = urls.get(fileName);
    if (url) URL.revokeObjectURL(url);
    urls.delete(fileName);
    await Run("readwrite", (store) => store.delete(fileName));
};

/**
 * Every kept photo's name.
 * @returns The names.
 */
export const WebPhotoNames = (): string[] => [...urls.keys()];
