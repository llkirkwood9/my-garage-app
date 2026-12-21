import type { SQLiteDatabase } from "expo-sqlite";
import type { Attachment, AttachmentOwner } from "../Models/Attachment";
import { NowStamp, Placeholders } from "../Lib/Database";
import { PhotoUri } from "../Lib/Photos";

/**
 * Attachments are shared by maintenance records, inspection items and documents, so these helpers run inside
 * the other services' calls and transactions rather than being called by hooks directly.
 */

type AttachmentRow = {
    Id: number;
    OwnerType: AttachmentOwner;
    OwnerId: number;
    FileName: string;
    Name: string;
    CreatedAt: string;
};

/**
 * Maps a row to the model, resolving the file on the device.
 * @param row The row.
 * @returns The attachment.
 */
const ToAttachment = (row: AttachmentRow): Attachment => ({
    id: row.Id,
    ownerType: row.OwnerType,
    ownerId: row.OwnerId,
    fileName: row.FileName,
    name: row.Name,
    uri: PhotoUri(row.FileName),
    createdAt: row.CreatedAt,
});

//*** GET METHODS ***//

/**
 * The photos on a set of owners, grouped by owner.
 * @param db The database or transaction.
 * @param ownerType What they are attached to.
 * @param ownerIds The owners.
 * @returns Each owner's photos, oldest first.
 */
export const LoadAttachments = async (
    db: SQLiteDatabase,
    ownerType: AttachmentOwner,
    ownerIds: number[]
): Promise<Map<number, Attachment[]>> => {
    const grouped = new Map<number, Attachment[]>();
    if (ownerIds.length === 0) return grouped;
    const rows = await db.getAllAsync<AttachmentRow>(
        `SELECT * FROM Attachments WHERE OwnerType = ? AND OwnerId IN (${Placeholders(ownerIds.length)}) ORDER BY Id`,
        [ownerType, ...ownerIds]
    );
    for (const row of rows) {
        const list = grouped.get(row.OwnerId) ?? [];
        list.push(ToAttachment(row));
        grouped.set(row.OwnerId, list);
    }
    return grouped;
};

/**
 * Every photo file the database refers to, so unused files can be tidied away.
 * @param db The database.
 * @returns The file names.
 */
export const LoadPhotoNamesInUse = async (db: SQLiteDatabase): Promise<Set<string>> => {
    const attachments = await db.getAllAsync<{ FileName: string }>(
        "SELECT FileName FROM Attachments"
    );
    const vehicles = await db.getAllAsync<{ FileName: string }>(
        "SELECT PhotoFileName AS FileName FROM Vehicles WHERE PhotoFileName IS NOT NULL"
    );
    return new Set([...attachments, ...vehicles].map((row) => row.FileName));
};

//*** PUT METHODS ***//

/**
 * Makes an owner's photos match the list being saved: new ones are added, missing ones removed.
 * @param db The transaction.
 * @param ownerType What they are attached to.
 * @param ownerId The owner.
 * @param attachments The photos it should have.
 * @returns The file names removed, to delete once the transaction has committed.
 */
export const SyncAttachments = async (
    db: SQLiteDatabase,
    ownerType: AttachmentOwner,
    ownerId: number,
    attachments: Attachment[]
): Promise<string[]> => {
    const existing = await db.getAllAsync<AttachmentRow>(
        "SELECT * FROM Attachments WHERE OwnerType = ? AND OwnerId = ?",
        [ownerType, ownerId]
    );
    const keep = new Set(attachments.filter((a) => a.id).map((a) => a.id));
    const removed = existing.filter((row) => !keep.has(row.Id));
    for (const row of removed) await db.runAsync("DELETE FROM Attachments WHERE Id = ?", [row.Id]);

    for (const attachment of attachments.filter((a) => !a.id && a.fileName)) {
        await db.runAsync(
            "INSERT INTO Attachments (OwnerType, OwnerId, FileName, Name, CreatedAt) VALUES (?, ?, ?, ?, ?)",
            [ownerType, ownerId, attachment.fileName!, attachment.name ?? "", NowStamp()]
        );
    }
    return removed.map((row) => row.FileName);
};

//*** DELETE METHODS ***//

/**
 * Removes every photo on a set of owners.
 * @param db The transaction.
 * @param ownerType What they are attached to.
 * @param ownerIds The owners.
 * @returns The file names removed, to delete once the transaction has committed.
 */
export const DeleteAttachmentsFor = async (
    db: SQLiteDatabase,
    ownerType: AttachmentOwner,
    ownerIds: number[]
): Promise<string[]> => {
    if (ownerIds.length === 0) return [];
    const where = `OwnerType = ? AND OwnerId IN (${Placeholders(ownerIds.length)})`;
    const rows = await db.getAllAsync<{ FileName: string }>(
        `SELECT FileName FROM Attachments WHERE ${where}`,
        [ownerType, ...ownerIds]
    );
    await db.runAsync(`DELETE FROM Attachments WHERE ${where}`, [ownerType, ...ownerIds]);
    return rows.map((row) => row.FileName);
};
