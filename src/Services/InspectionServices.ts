import type { FollowUp, Inspection, InspectionItem, InspectionStatus } from "../Models/Inspection";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction, Placeholders } from "../Lib/Database";
import { Today } from "../Lib/Format";
import { ValidateInspection, WithFollowUps } from "../Lib/InspectionRules";
import { DeletePhotoFiles } from "../Lib/Photos";
import { ReadSettings } from "../Lib/SettingsStore";
import { DeleteAttachmentsFor, LoadAttachments, SyncAttachments } from "./AttachmentServices";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { LoadFollowUps } from "./Queries";
import { RaiseOdometer } from "./VehicleServices";

type InspectionRow = {
    Id: number;
    VehicleId: number;
    InspectionDate: string;
    Odometer: number | null;
    Inspector: string;
    Notes: string;
    CreatedAt: string;
    GreenCount?: number;
    YellowCount?: number;
    RedCount?: number;
};

type ItemRow = {
    Id: number;
    InspectionId: number;
    Name: string;
    Status: InspectionStatus;
    Notes: string;
    FollowUpDays: number | null;
    FollowUpDate: string | null;
    ResolvedAt: string | null;
    SortOrder: number;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The inspection, without items.
 */
const ToInspection = (row: InspectionRow): Inspection => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    inspectionDate: row.InspectionDate,
    odometer: row.Odometer,
    inspector: row.Inspector,
    notes: row.Notes,
    createdAt: row.CreatedAt,
    greenCount: row.GreenCount ?? 0,
    yellowCount: row.YellowCount ?? 0,
    redCount: row.RedCount ?? 0,
});

/**
 * Maps an item row to the model.
 * @param row The row.
 * @returns The item, without photos.
 */
const ToItem = (row: ItemRow): InspectionItem => ({
    id: row.Id,
    inspectionId: row.InspectionId,
    name: row.Name,
    status: row.Status,
    notes: row.Notes,
    followUpDays: row.FollowUpDays,
    followUpDate: row.FollowUpDate,
    resolvedAt: row.ResolvedAt,
    sortOrder: row.SortOrder,
});

//*** GET METHODS ***//

/**
 * A vehicle's inspections, newest first, with counts by colour.
 * @param vehicleId The vehicle.
 * @returns The inspections; empty on failure.
 */
export const GetInspections = async (vehicleId: number): Promise<Inspection[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<InspectionRow>(
                `SELECT i.*,
                    (SELECT COUNT(*) FROM InspectionItems it WHERE it.InspectionId = i.Id AND it.Status = 'Green') AS GreenCount,
                    (SELECT COUNT(*) FROM InspectionItems it WHERE it.InspectionId = i.Id AND it.Status = 'Yellow') AS YellowCount,
                    (SELECT COUNT(*) FROM InspectionItems it WHERE it.InspectionId = i.Id AND it.Status = 'Red') AS RedCount
                 FROM Inspections i WHERE i.VehicleId = ? ORDER BY i.InspectionDate DESC, i.Id DESC`,
                [vehicleId]
            );
            return rows.map(ToInspection);
        },
        [],
        "Inspections couldn't be loaded."
    );

/**
 * One inspection with its items and their photos.
 * @param id The inspection.
 * @returns The inspection, or null when it doesn't exist or can't be read.
 */
export const GetInspection = async (id: number): Promise<Inspection | null> =>
    CallDb(
        async () => {
            const db = DB();
            const row = await db.getFirstAsync<InspectionRow>(
                "SELECT * FROM Inspections WHERE Id = ?",
                [id]
            );
            if (!row) return null;
            const items = (
                await db.getAllAsync<ItemRow>(
                    "SELECT * FROM InspectionItems WHERE InspectionId = ? ORDER BY SortOrder, Id",
                    [id]
                )
            ).map(ToItem);
            const photos = await LoadAttachments(
                db,
                "InspectionItem",
                items.map((i) => i.id!)
            );
            return {
                ...ToInspection(row),
                items: items.map((item) => ({ ...item, attachments: photos.get(item.id!) ?? [] })),
            };
        },
        null,
        "The inspection couldn't be loaded."
    );

/**
 * One item off an inspection, without its photos.
 * @param itemId The item.
 * @param vehicleId The vehicle it must belong to.
 * @returns The item, or null when it doesn't exist or can't be read.
 */
export const GetInspectionItem = async (
    itemId: number,
    vehicleId: number
): Promise<InspectionItem | null> =>
    CallDb(
        async () => {
            const row = await DB().getFirstAsync<ItemRow>(
                `SELECT it.* FROM InspectionItems it JOIN Inspections i ON i.Id = it.InspectionId
                 WHERE it.Id = ? AND i.VehicleId = ?`,
                [itemId, vehicleId]
            );
            return row ? ToItem(row) : null;
        },
        null,
        "The inspection item couldn't be loaded."
    );

/**
 * Yellow and red items still waiting to be dealt with.
 * @param vehicleId Only this vehicle's, when given.
 * @returns The follow-ups; empty on failure.
 */
export const GetFollowUps = async (vehicleId?: number): Promise<FollowUp[]> =>
    CallDb(() => LoadFollowUps(DB(), vehicleId), [], "Inspection follow-ups couldn't be loaded.");

//*** PUT METHODS ***//

/**
 * Adds or updates an inspection with all of its items and photos. Follow-up dates are worked out
 * here from the inspection date and settings, then notifications are rescheduled.
 * @param inspection The inspection; no id adds it.
 * @returns The saved inspection, or null when it was rejected or failed.
 */
export const SaveInspection = async (inspection: Inspection): Promise<Inspection | null> => {
    if (!inspection.vehicleId) return null;
    if (Rejected(ValidateInspection(inspection))) return null;
    const items = WithFollowUps(inspection, ReadSettings());

    let raised = false;
    const saved = await CallDb(async () => {
        const db = DB();
        let id = inspection.id ?? 0;
        let removed: string[] = [];
        await RunInTransaction(db, async (txn) => {
            const values = [
                inspection.inspectionDate!,
                inspection.odometer ?? null,
                inspection.inspector?.trim() ?? "",
                inspection.notes ?? "",
            ];
            if (id) {
                await txn.runAsync(
                    "UPDATE Inspections SET InspectionDate = ?, Odometer = ?, Inspector = ?, Notes = ? WHERE Id = ?",
                    [...values, id]
                );
            } else {
                const result = await txn.runAsync(
                    "INSERT INTO Inspections (InspectionDate, Odometer, Inspector, Notes, VehicleId, CreatedAt) VALUES (?, ?, ?, ?, ?, ?)",
                    [...values, inspection.vehicleId!, NowStamp()]
                );
                id = result.lastInsertRowId;
            }

            // Items no longer on the list go, with their photos.
            const keep = items.filter((item) => item.id).map((item) => item.id!);
            const gone = await txn.getAllAsync<{ Id: number }>(
                `SELECT Id FROM InspectionItems WHERE InspectionId = ? ${keep.length ? `AND Id NOT IN (${Placeholders(keep.length)})` : ""}`,
                [id, ...keep]
            );
            removed = await DeleteAttachmentsFor(
                txn,
                "InspectionItem",
                gone.map((g) => g.Id)
            );
            for (const row of gone)
                await txn.runAsync("DELETE FROM InspectionItems WHERE Id = ?", [row.Id]);

            for (const item of items) {
                const itemValues = [
                    item.name!.trim(),
                    item.status ?? "NA",
                    item.notes ?? "",
                    item.followUpDays ?? null,
                    item.followUpDate ?? null,
                    item.resolvedAt ?? null,
                    item.sortOrder ?? 0,
                ];
                let itemId = item.id ?? 0;
                if (itemId) {
                    await txn.runAsync(
                        `UPDATE InspectionItems SET Name = ?, Status = ?, Notes = ?, FollowUpDays = ?, FollowUpDate = ?,
                         ResolvedAt = ?, SortOrder = ? WHERE Id = ? AND InspectionId = ?`,
                        [...itemValues, itemId, id]
                    );
                } else {
                    const result = await txn.runAsync(
                        `INSERT INTO InspectionItems (Name, Status, Notes, FollowUpDays, FollowUpDate, ResolvedAt, SortOrder, InspectionId)
                         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                        [...itemValues, id]
                    );
                    itemId = result.lastInsertRowId;
                }
                removed.push(
                    ...(await SyncAttachments(
                        txn,
                        "InspectionItem",
                        itemId,
                        item.attachments ?? []
                    ))
                );
            }
            raised = await RaiseOdometer(txn, inspection.vehicleId!, inspection.odometer);
        });
        DeletePhotoFiles(removed);
        return GetInspection(id);
    }, null);

    if (!saved) return null;
    if (raised) await CheckMileage(inspection.vehicleId);
    await SyncNotifications();
    return saved;
};

//*** PATCH METHODS ***//

/**
 * Marks a yellow or red item dealt with, or not, which stops or restarts its reminder.
 * @param itemId The item.
 * @param resolved True when it has been dealt with.
 * @returns True when it was saved.
 */
export const SetFollowUpResolved = async (itemId: number, resolved: boolean): Promise<boolean> => {
    const ok = await CallDb(async () => {
        await DB().runAsync("UPDATE InspectionItems SET ResolvedAt = ? WHERE Id = ?", [
            resolved ? Today() : null,
            itemId,
        ]);
        return true;
    }, false);
    if (ok) await SyncNotifications();
    return ok;
};

//*** DELETE METHODS ***//

/**
 * Deletes an inspection with its items and photos.
 * @param id The inspection.
 * @returns True when it was deleted.
 */
export const DeleteInspection = async (id: number): Promise<boolean> => {
    const files = await CallDb(async () => {
        let removed: string[] = [];
        await RunInTransaction(DB(), async (txn) => {
            const items = await txn.getAllAsync<{ Id: number }>(
                "SELECT Id FROM InspectionItems WHERE InspectionId = ?",
                [id]
            );
            removed = await DeleteAttachmentsFor(
                txn,
                "InspectionItem",
                items.map((i) => i.Id)
            );
            await txn.runAsync("DELETE FROM Inspections WHERE Id = ?", [id]);
        });
        return removed;
    }, null);
    if (files === null) return false;
    DeletePhotoFiles(files);
    await SyncNotifications();
    return true;
};
