import type { SQLiteDatabase } from "expo-sqlite";
import type { FollowUp, InspectionStatus } from "../Models/Inspection";
import type { Reminder } from "../Models/Reminder";
import type { VehicleDocument } from "../Models/VehicleDocument";
import { EstimateDate } from "../Lib/MileageRules";
import type { Reading } from "../Lib/MileageRules";
import { UnderWarranty } from "../Lib/MaintenanceRules";
import { VehicleName } from "../Lib/VehicleRules";

/**
 * Reads more than one service needs: the reminder and inspection screens show them, and the
 * notification sync schedules from them. Kept apart so those services don't import each other.
 */

type ReminderRow = {
    Id: number;
    VehicleId: number;
    Title: string;
    Notes: string;
    DueDate: string | null;
    DueOdometer: number | null;
    RepeatMonths: number | null;
    RepeatDistance: number | null;
    MileageAlerted: number;
    CompletedAt: string | null;
    CreatedAt: string;
    VehicleName: string;
    VehicleYear: number | null;
    VehicleMake: string;
    VehicleModel: string;
    VehicleOdometer: number | null;
};

/**
 * Maps a reminder row, with its vehicle's name and odometer, to the model.
 * @param row The row.
 * @returns The reminder.
 */
const ToReminder = (row: ReminderRow): Reminder => ({
    id: row.Id,
    vehicleId: row.VehicleId,
    title: row.Title,
    notes: row.Notes,
    dueDate: row.DueDate,
    dueOdometer: row.DueOdometer,
    repeatMonths: row.RepeatMonths,
    repeatDistance: row.RepeatDistance,
    mileageAlerted: row.MileageAlerted,
    completedAt: row.CompletedAt,
    createdAt: row.CreatedAt,
    vehicleName: VehicleName({
        name: row.VehicleName,
        year: row.VehicleYear,
        make: row.VehicleMake,
        model: row.VehicleModel,
    }),
    vehicleOdometer: row.VehicleOdometer,
});

const REMINDER_SELECT = `
    SELECT r.*, v.Name AS VehicleName, v.Year AS VehicleYear, v.Make AS VehicleMake,
           v.Model AS VehicleModel, v.Odometer AS VehicleOdometer
    FROM Reminders r JOIN Vehicles v ON v.Id = r.VehicleId`;

/**
 * Every dated odometer reading, wherever it was logged, by vehicle.
 * @param db The database.
 * @param vehicleId Only one vehicle's, when given.
 * @returns Each vehicle's readings, in no particular order.
 */
export const LoadReadings = async (
    db: SQLiteDatabase,
    vehicleId?: number
): Promise<Map<number, Reading[]>> => {
    const rows = await db.getAllAsync<{ VehicleId: number; Date: string; Odometer: number }>(
        `SELECT * FROM (
             SELECT VehicleId, ReadingDate AS Date, Odometer FROM OdometerReadings
             UNION SELECT VehicleId, ServiceDate, Odometer FROM MaintenanceRecords
             UNION SELECT VehicleId, FillDate, Odometer FROM FuelLogs
             UNION SELECT VehicleId, InspectionDate, Odometer FROM Inspections
             UNION SELECT VehicleId, LogDate, Odometer FROM TireLogs
             UNION SELECT VehicleId, TripDate, EndOdometer FROM Trips)
         WHERE Odometer IS NOT NULL ${vehicleId ? "AND VehicleId = ?" : ""}`,
        vehicleId ? [vehicleId] : []
    );
    const grouped = new Map<number, Reading[]>();
    for (const row of rows) {
        const list = grouped.get(row.VehicleId) ?? [];
        list.push({ date: row.Date, odometer: row.Odometer });
        grouped.set(row.VehicleId, list);
    }
    return grouped;
};

/**
 * Reminders, soonest due first, then those due by odometer only.
 * @param db The database.
 * @param options Only one vehicle's; include done one-offs. Archived vehicles' are left out unless
 * a vehicle or reminder is named.
 * @returns The reminders.
 */
export const LoadReminders = async (
    db: SQLiteDatabase,
    options: { vehicleId?: number; reminderId?: number; includeDone?: boolean } = {}
): Promise<Reminder[]> => {
    const where: string[] = [];
    const params: (number | string)[] = [];
    if (options.vehicleId) {
        where.push("r.VehicleId = ?");
        params.push(options.vehicleId);
    }
    if (options.reminderId) {
        where.push("r.Id = ?");
        params.push(options.reminderId);
    }
    // Across the garage, archived vehicles are left out.
    if (!options.vehicleId && !options.reminderId) where.push("v.ArchivedAt IS NULL");
    if (!options.includeDone) where.push("r.CompletedAt IS NULL");
    const rows = await db.getAllAsync<ReminderRow>(
        `${REMINDER_SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY r.CompletedAt IS NOT NULL, r.DueDate IS NULL, r.DueDate, r.DueOdometer`,
        params
    );
    const readings = await LoadReadings(db, options.vehicleId);
    return rows.map(ToReminder).map((reminder) => ({
        ...reminder,
        estimatedDate:
            reminder.completedAt || reminder.dueOdometer === null
                ? null
                : EstimateDate(
                      reminder.dueOdometer!,
                      readings.get(reminder.vehicleId!) ?? [],
                      reminder.vehicleOdometer
                  ),
    }));
};

/** A warranty still running. */
export type Warranty = {
    recordId: number;
    vehicleId: number;
    vehicleName: string;
    title: string;
    /** yyyy-mm-dd it ends, or will probably be driven past. */
    endDate: string;
    /** The end is an estimate from the reading it runs out at. */
    estimated: boolean;
};

/**
 * Warranties still running on vehicles in the garage, with the day each ends. One that goes by
 * odometer only, with too little driving logged to say when, is left out.
 * @param db The database.
 * @returns The warranties.
 */
export const LoadWarranties = async (db: SQLiteDatabase): Promise<Warranty[]> => {
    const rows = await db.getAllAsync<{
        Id: number;
        VehicleId: number;
        Title: string;
        WarrantyDate: string | null;
        WarrantyOdometer: number | null;
        VehicleName: string;
        VehicleYear: number | null;
        VehicleMake: string;
        VehicleModel: string;
        VehicleOdometer: number | null;
    }>(
        `SELECT m.Id, m.VehicleId, m.Title, m.WarrantyDate, m.WarrantyOdometer, v.Name AS VehicleName,
                v.Year AS VehicleYear, v.Make AS VehicleMake, v.Model AS VehicleModel, v.Odometer AS VehicleOdometer
         FROM MaintenanceRecords m JOIN Vehicles v ON v.Id = m.VehicleId
         WHERE v.ArchivedAt IS NULL AND (m.WarrantyDate IS NOT NULL OR m.WarrantyOdometer IS NOT NULL)`
    );
    if (rows.length === 0) return [];
    const readings = await LoadReadings(db);
    return rows.flatMap((row) => {
        const running = UnderWarranty(
            { warrantyDate: row.WarrantyDate, warrantyOdometer: row.WarrantyOdometer },
            row.VehicleOdometer
        );
        if (!running) return [];
        const reached =
            row.WarrantyOdometer === null
                ? null
                : EstimateDate(
                      row.WarrantyOdometer,
                      readings.get(row.VehicleId) ?? [],
                      row.VehicleOdometer
                  );
        const estimated = Boolean(reached && !(row.WarrantyDate && row.WarrantyDate <= reached));
        const endDate = estimated ? reached : row.WarrantyDate;
        if (!endDate) return [];
        return [
            {
                recordId: row.Id,
                vehicleId: row.VehicleId,
                vehicleName: VehicleName({
                    name: row.VehicleName,
                    year: row.VehicleYear,
                    make: row.VehicleMake,
                    model: row.VehicleModel,
                }),
                title: row.Title,
                endDate,
                estimated,
            },
        ];
    });
};

type FollowUpRow = {
    ItemId: number;
    InspectionId: number;
    VehicleId: number;
    Name: string;
    Status: InspectionStatus;
    Notes: string;
    InspectionDate: string;
    FollowUpDate: string | null;
    VehicleName: string;
    VehicleYear: number | null;
    VehicleMake: string;
    VehicleModel: string;
};

/**
 * Yellow and red items not yet dealt with, soonest follow-up first. An item is dropped once a
 * later inspection of the same vehicle checks an item of the same name, since that later result
 * is the vehicle's current state.
 * @param db The database.
 * @param vehicleId Only one vehicle's, when given; otherwise all but archived vehicles'.
 * @returns The follow-ups.
 */
export const LoadFollowUps = async (
    db: SQLiteDatabase,
    vehicleId?: number
): Promise<FollowUp[]> => {
    const rows = await db.getAllAsync<FollowUpRow>(
        `SELECT it.Id AS ItemId, it.InspectionId, i.VehicleId, it.Name, it.Status, it.Notes,
                i.InspectionDate, it.FollowUpDate, v.Name AS VehicleName, v.Year AS VehicleYear,
                v.Make AS VehicleMake, v.Model AS VehicleModel
         FROM InspectionItems it
         JOIN Inspections i ON i.Id = it.InspectionId
         JOIN Vehicles v ON v.Id = i.VehicleId
         WHERE it.Status IN ('Yellow', 'Red') AND it.ResolvedAt IS NULL
           ${vehicleId ? "AND i.VehicleId = ?" : "AND v.ArchivedAt IS NULL"}
           AND NOT EXISTS (
               SELECT 1 FROM InspectionItems later
               JOIN Inspections li ON li.Id = later.InspectionId
               WHERE li.VehicleId = i.VehicleId
                 AND lower(later.Name) = lower(it.Name)
                 AND (li.InspectionDate > i.InspectionDate
                      OR (li.InspectionDate = i.InspectionDate AND li.Id > i.Id)))
         ORDER BY it.FollowUpDate, it.Status DESC`,
        vehicleId ? [vehicleId] : []
    );
    return rows.map((row) => ({
        itemId: row.ItemId,
        inspectionId: row.InspectionId,
        vehicleId: row.VehicleId,
        vehicleName: VehicleName({
            name: row.VehicleName,
            year: row.VehicleYear,
            make: row.VehicleMake,
            model: row.VehicleModel,
        }),
        name: row.Name,
        status: row.Status,
        notes: row.Notes,
        inspectionDate: row.InspectionDate,
        followUpDate: row.FollowUpDate,
    }));
};

type DocumentRow = {
    Id: number;
    VehicleId: number;
    Title: string;
    Notes: string;
    ExpiryDate: string | null;
    CreatedAt: string;
    AttachmentCount: number;
    VehicleName: string;
    VehicleYear: number | null;
    VehicleMake: string;
    VehicleModel: string;
};

/**
 * Documents, soonest to expire first, then those that don't.
 * @param db The database.
 * @param options Only one vehicle's, or one document.
 * @returns The documents, without their photos.
 */
export const LoadDocuments = async (
    db: SQLiteDatabase,
    options: { vehicleId?: number; documentId?: number } = {}
): Promise<VehicleDocument[]> => {
    const where: string[] = [];
    const params: number[] = [];
    if (options.vehicleId) {
        where.push("d.VehicleId = ?");
        params.push(options.vehicleId);
    }
    if (options.documentId) {
        where.push("d.Id = ?");
        params.push(options.documentId);
    }
    // Across the garage, archived vehicles are left out.
    if (!options.vehicleId && !options.documentId) where.push("v.ArchivedAt IS NULL");
    const rows = await db.getAllAsync<DocumentRow>(
        `SELECT d.*, v.Name AS VehicleName, v.Year AS VehicleYear, v.Make AS VehicleMake, v.Model AS VehicleModel,
                (SELECT COUNT(*) FROM Attachments a WHERE a.OwnerType = 'Document' AND a.OwnerId = d.Id) AS AttachmentCount
         FROM Documents d JOIN Vehicles v ON v.Id = d.VehicleId
         ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
         ORDER BY d.ExpiryDate IS NULL, d.ExpiryDate, d.Title`,
        params
    );
    return rows.map((row) => ({
        id: row.Id,
        vehicleId: row.VehicleId,
        title: row.Title,
        notes: row.Notes,
        expiryDate: row.ExpiryDate,
        attachmentCount: row.AttachmentCount,
        vehicleName: VehicleName({
            name: row.VehicleName,
            year: row.VehicleYear,
            make: row.VehicleMake,
            model: row.VehicleModel,
        }),
        createdAt: row.CreatedAt,
    }));
};
