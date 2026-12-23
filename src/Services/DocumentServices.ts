import type { VehicleDocument } from "../Models/VehicleDocument";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { ValidateDocument } from "../Lib/DocumentRules";
import { DeletePhotoFiles } from "../Lib/Photos";
import { ClearSnoozed } from "../Lib/Snooze";
import { DeleteAttachmentsFor, LoadAttachments, SyncAttachments } from "./AttachmentServices";
import { SyncNotifications } from "./NotificationServices";
import { LoadDocuments } from "./Queries";

//*** GET METHODS ***//

/**
 * Documents, soonest to expire first.
 * @param vehicleId Only this vehicle's, when given.
 * @returns The documents; empty on failure.
 */
export const GetDocuments = async (vehicleId?: number): Promise<VehicleDocument[]> =>
    CallDb(() => LoadDocuments(DB(), { vehicleId }), [], "Documents couldn't be loaded.");

/**
 * One document with its photos.
 * @param id The document.
 * @returns The document, or null when it doesn't exist or can't be read.
 */
export const GetDocument = async (id: number): Promise<VehicleDocument | null> =>
    CallDb(
        async () => {
            const db = DB();
            const [document] = await LoadDocuments(db, { documentId: id });
            if (!document) return null;
            const photos = await LoadAttachments(db, "Document", [id]);
            return { ...document, attachments: photos.get(id) ?? [] };
        },
        null,
        "The document couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates a document with its photos, then reschedules notifications.
 * @param document The document; no id adds it.
 * @returns True when it was saved.
 */
export const SaveDocument = async (document: VehicleDocument): Promise<boolean> => {
    if (!document.vehicleId) return false;
    if (Rejected(ValidateDocument(document))) return false;
    const removed = await CallDb(async () => {
        let files: string[] = [];
        await RunInTransaction(DB(), async (txn) => {
            let id = document.id ?? 0;
            const values = [
                document.title!.trim(),
                document.notes ?? "",
                document.expiryDate ?? null,
            ];
            if (id) {
                await txn.runAsync(
                    "UPDATE Documents SET Title = ?, Notes = ?, ExpiryDate = ? WHERE Id = ?",
                    [...values, id]
                );
            } else {
                const result = await txn.runAsync(
                    "INSERT INTO Documents (Title, Notes, ExpiryDate, VehicleId, CreatedAt) VALUES (?, ?, ?, ?, ?)",
                    [...values, document.vehicleId!, NowStamp()]
                );
                id = result.lastInsertRowId;
            }
            files = await SyncAttachments(txn, "Document", id, document.attachments ?? []);
        });
        return files;
    }, null);
    if (removed === null) return false;
    DeletePhotoFiles(removed);
    if (document.id) ClearSnoozed(`document:${document.id}`);
    await SyncNotifications();
    return true;
};

//*** DELETE METHODS ***//

/**
 * Deletes a document and its photos.
 * @param id The document.
 * @returns True when it was deleted.
 */
export const DeleteDocument = async (id: number): Promise<boolean> => {
    const files = await CallDb(async () => {
        let removed: string[] = [];
        await RunInTransaction(DB(), async (txn) => {
            removed = await DeleteAttachmentsFor(txn, "Document", [id]);
            await txn.runAsync("DELETE FROM Documents WHERE Id = ?", [id]);
        });
        return removed;
    }, null);
    if (files === null) return false;
    DeletePhotoFiles(files);
    await SyncNotifications();
    return true;
};
