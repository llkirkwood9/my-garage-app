import type { SQLiteDatabase } from "expo-sqlite";
import type { MaintenanceItem, MaintenanceRecord } from "../Models/MaintenanceRecord";
import { CallDb, Rejected } from "../Lib/CallDb";
import { DB, NowStamp, RunInTransaction } from "../Lib/Database";
import { Today } from "../Lib/Format";
import { SettleServices, ValidateMaintenance } from "../Lib/MaintenanceRules";
import { DeletePhotoFiles } from "../Lib/Photos";
import { ClearSnoozed } from "../Lib/Snooze";
import { DeleteAttachmentsFor, LoadAttachments, SyncAttachments } from "./AttachmentServices";
import { CheckMileage, SyncNotifications } from "./NotificationServices";
import { RaiseOdometer } from "./VehicleServices";

type MaintenanceRow = {
    Id: number;
    VehicleId: number;
    Title: string;
    Category: string;
    ServiceDate: string;
    Odometer: number | null;
    CostCents: number | null;
    Shop: string;
    Notes: string;
    WarrantyDate: string | null;
    WarrantyOdometer: number | null;
    CreatedAt: string;
    AttachmentCount?: number;
};

/**
 * Maps a row to the model.
 * @param row The row.
 * @returns The record.
 */
const ToMaintenance = (row: MaintenanceRow): MaintenanceRecord => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    title: row.Title,
    category: row.Category,
    serviceDate: row.ServiceDate,
    odometer: row.Odometer,
    costCents: row.CostCents,
    shop: row.Shop,
    notes: row.Notes,
    warrantyDate: row.WarrantyDate,
    warrantyOdometer: row.WarrantyOdometer,
    createdAt: row.CreatedAt,
    attachmentCount: row.AttachmentCount ?? 0,
});

/**
 * The services on records that have several.
 * @param db The database.
 * @param where Which records, as SQL on MaintenanceRecords m.
 * @param id The id in that SQL.
 * @returns The services by record, in order.
 */
const LoadServices = async (
    db: SQLiteDatabase,
    where: "m.Id = ?" | "m.VehicleId = ?",
    id: number
): Promise<Map<number, MaintenanceItem[]>> => {
    const rows = await db.getAllAsync<{
        RecordId: number;
        Name: string;
        Category: string;
        CostCents: number | null;
    }>(
        `SELECT i.* FROM MaintenanceItems i JOIN MaintenanceRecords m ON m.Id = i.RecordId
         WHERE ${where} ORDER BY i.SortOrder, i.Id`,
        [id]
    );
    const grouped = new Map<number, MaintenanceItem[]>();
    for (const row of rows)
        grouped.set(row.RecordId, [
            ...(grouped.get(row.RecordId) ?? []),
            { name: row.Name, category: row.Category, costCents: row.CostCents },
        ]);
    return grouped;
};

/** What has been typed before, to offer again. */
export type MaintenanceSuggestions = {
    services: { name: string; category: string }[];
    shops: string[];
};

//*** GET METHODS ***//

/**
 * The services and shops used before on any vehicle, most used first.
 * @returns The suggestions; empty on failure.
 */
export const GetSuggestions = async (): Promise<MaintenanceSuggestions> =>
    CallDb(
        async () => {
            const db = DB();
            const services = await db.getAllAsync<{ Name: string; Category: string }>(
                `SELECT Name, MAX(Category) AS Category FROM (
                     SELECT Name, Category FROM MaintenanceItems
                     UNION ALL
                     SELECT Title, Category FROM MaintenanceRecords m
                     WHERE NOT EXISTS (SELECT 1 FROM MaintenanceItems i WHERE i.RecordId = m.Id))
                 GROUP BY lower(Name) ORDER BY COUNT(*) DESC, Name`
            );
            const shops = await db.getAllAsync<{ Shop: string }>(
                `SELECT Shop FROM MaintenanceRecords WHERE Shop <> ''
                 GROUP BY lower(Shop) ORDER BY COUNT(*) DESC, Shop`
            );
            return {
                services: services.map((row) => ({ name: row.Name, category: row.Category })),
                shops: shops.map((row) => row.Shop),
            };
        },
        { services: [], shops: [] },
        "Suggestions couldn't be loaded."
    );

/**
 * A vehicle's maintenance history, newest first.
 * @param vehicleId The vehicle.
 * @param withReceipts Also load each record's receipts, for printing.
 * @returns The records; empty on failure.
 */
export const GetMaintenance = async (
    vehicleId: number,
    withReceipts = false
): Promise<MaintenanceRecord[]> =>
    CallDb(
        async () => {
            const db = DB();
            const rows = await db.getAllAsync<MaintenanceRow>(
                `SELECT m.*, (SELECT COUNT(*) FROM Attachments a WHERE a.OwnerType = 'Maintenance' AND a.OwnerId = m.Id) AS AttachmentCount
                 FROM MaintenanceRecords m WHERE m.VehicleId = ? ORDER BY m.ServiceDate DESC, m.Id DESC`,
                [vehicleId]
            );
            const services = await LoadServices(db, "m.VehicleId = ?", vehicleId);
            const records = rows.map((row) => ({
                ...ToMaintenance(row),
                items: services.get(row.Id) ?? [],
            }));
            if (!withReceipts) return records;
            const receipts = await LoadAttachments(
                db,
                "Maintenance",
                records.map((r) => r.id!)
            );
            return records.map((record) => ({
                ...record,
                attachments: receipts.get(record.id!) ?? [],
            }));
        },
        [],
        "The maintenance history couldn't be loaded."
    );

/**
 * One record with its receipts.
 * @param id The record.
 * @returns The record, or null when it doesn't exist or can't be read.
 */
export const GetMaintenanceRecord = async (id: number): Promise<MaintenanceRecord | null> =>
    CallDb(
        async () => {
            const db = DB();
            const row = await db.getFirstAsync<MaintenanceRow>(
                "SELECT * FROM MaintenanceRecords WHERE Id = ?",
                [id]
            );
            if (!row) return null;
            const receipts = await LoadAttachments(db, "Maintenance", [id]);
            const services = await LoadServices(db, "m.Id = ?", id);
            return {
                ...ToMaintenance(row),
                items: services.get(id) ?? [],
                attachments: receipts.get(id) ?? [],
            };
        },
        null,
        "The record couldn't be loaded."
    );

//*** PUT METHODS ***//

/**
 * Adds or updates a record with its receipts, and raises the vehicle's odometer if this reading
 * is higher.
 * @param entered The record; no id adds it.
 * @param repairedItemId The inspection item this fixed, which is marked dealt with.
 * @returns The saved record, or null when it was rejected or failed.
 */
export const SaveMaintenance = async (
    entered: MaintenanceRecord,
    repairedItemId: number | null = null
): Promise<MaintenanceRecord | null> => {
    const record = SettleServices(entered);
    if (!record.vehicleId) return null;
    if (Rejected(ValidateMaintenance(record))) return null;

    let raised = false;
    const saved = await CallDb(async () => {
        const db = DB();
        let id = record.id ?? 0;
        let removed: string[] = [];
        await RunInTransaction(db, async (txn) => {
            const values = [
                record.title!.trim(),
                record.category?.trim() ?? "",
                record.serviceDate!,
                record.odometer ?? null,
                record.costCents ?? null,
                record.shop?.trim() ?? "",
                record.notes ?? "",
                record.warrantyDate ?? null,
                record.warrantyOdometer ?? null,
            ];
            if (id) {
                await txn.runAsync(
                    `UPDATE MaintenanceRecords SET Title = ?, Category = ?, ServiceDate = ?, Odometer = ?, CostCents = ?,
                     Shop = ?, Notes = ?, WarrantyDate = ?, WarrantyOdometer = ? WHERE Id = ?`,
                    [...values, id]
                );
            } else {
                const result = await txn.runAsync(
                    `INSERT INTO MaintenanceRecords (Title, Category, ServiceDate, Odometer, CostCents, Shop, Notes, WarrantyDate, WarrantyOdometer, VehicleId, CreatedAt)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [...values, record.vehicleId!, NowStamp()]
                );
                id = result.lastInsertRowId;
            }
            await txn.runAsync("DELETE FROM MaintenanceItems WHERE RecordId = ?", [id]);
            for (const [index, item] of (record.items ?? []).entries())
                await txn.runAsync(
                    "INSERT INTO MaintenanceItems (RecordId, Name, Category, CostCents, SortOrder) VALUES (?, ?, ?, ?, ?)",
                    [id, item.name.trim(), item.category ?? "", item.costCents ?? null, index]
                );
            removed = await SyncAttachments(txn, "Maintenance", id, record.attachments ?? []);
            raised = await RaiseOdometer(txn, record.vehicleId!, record.odometer);
            if (repairedItemId)
                await txn.runAsync(
                    `UPDATE InspectionItems SET ResolvedAt = ?
                     WHERE Id = ? AND InspectionId IN (SELECT Id FROM Inspections WHERE VehicleId = ?)`,
                    [Today(), repairedItemId, record.vehicleId!]
                );
        });
        DeletePhotoFiles(removed);
        return GetMaintenanceRecord(id);
    }, null);

    if (saved && raised) await CheckMileage(record.vehicleId);
    if (saved) {
        ClearSnoozed(`warranty:${saved.id}`);
        await SyncNotifications();
    }
    return saved;
};

//*** DELETE METHODS ***//

/**
 * Deletes a record and its receipts.
 * @param id The record.
 * @returns True when it was deleted.
 */
export const DeleteMaintenance = async (id: number): Promise<boolean> => {
    const files = await CallDb(async () => {
        let removed: string[] = [];
        await RunInTransaction(DB(), async (txn) => {
            removed = await DeleteAttachmentsFor(txn, "Maintenance", [id]);
            await txn.runAsync("DELETE FROM MaintenanceRecords WHERE Id = ?", [id]);
        });
        return removed;
    }, null);
    if (files === null) return false;
    DeletePhotoFiles(files);
    await SyncNotifications();
    return true;
};
