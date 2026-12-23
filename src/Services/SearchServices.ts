import { CallDb } from "../Lib/CallDb";
import { DB } from "../Lib/Database";
import { Links } from "../Lib/Screens";
import type { SearchItem } from "../Lib/SearchRules";
import { VehicleName } from "../Lib/VehicleRules";

type SearchRow = {
    Kind: SearchItem["kind"];
    Id: number;
    /** An inspection item's inspection; otherwise the same as Id. */
    ParentId: number;
    VehicleId: number;
    Title: string;
    Date: string | null;
    Body: string;
    Name: string;
    Year: number | null;
    Make: string;
    Model: string;
};

/**
 * The screen a result opens.
 * @param row The row.
 * @returns The path.
 */
const UrlFor = (row: SearchRow): string => {
    switch (row.Kind) {
        case "Maintenance":
            return Links.maintenance(row.VehicleId, row.Id);
        case "Inspection":
            return Links.inspection(row.VehicleId, row.ParentId);
        case "Document":
            return Links.document(row.VehicleId, row.Id);
        case "Spec":
            return Links.specs(row.VehicleId);
        case "Expense":
            return Links.costs(row.VehicleId);
        case "Trip":
            return Links.trips(row.VehicleId);
        case "Tires":
            return Links.tires(row.VehicleId);
        default:
            return Links.vehicle(row.VehicleId);
    }
};

//*** GET METHODS ***//

/**
 * Everything that can be searched, archived vehicles included, newest first.
 * @returns The items; empty on failure.
 */
export const GetSearchItems = async (): Promise<SearchItem[]> =>
    CallDb(
        async () => {
            const rows = await DB().getAllAsync<SearchRow>(
                `SELECT s.*, v.Name, v.Year, v.Make, v.Model FROM (
                     SELECT 'Vehicle' AS Kind, Id, Id AS ParentId, Id AS VehicleId, '' AS Title, NULL AS Date,
                            Trim || ' ' || Vin || ' ' || LicensePlate || ' ' || Notes AS Body FROM Vehicles
                     UNION ALL
                     SELECT 'Maintenance', m.Id, m.Id, m.VehicleId, m.Title, m.ServiceDate,
                            m.Category || ' ' || m.Shop || ' ' || m.Notes || ' ' || COALESCE((
                                SELECT GROUP_CONCAT(i.Name || ' ' || i.Category, ' ')
                                FROM MaintenanceItems i WHERE i.RecordId = m.Id), '')
                     FROM MaintenanceRecords m
                     UNION ALL
                     SELECT 'Reminder', Id, Id, VehicleId, Title, DueDate, Notes
                     FROM Reminders WHERE CompletedAt IS NULL
                     UNION ALL
                     SELECT 'Inspection', Id, Id, VehicleId, 'Inspection', InspectionDate, Inspector || ' ' || Notes
                     FROM Inspections
                     UNION ALL
                     SELECT 'Inspection', it.Id, i.Id, i.VehicleId, it.Name, i.InspectionDate, it.Notes || ' ' || it.Status
                     FROM InspectionItems it JOIN Inspections i ON i.Id = it.InspectionId
                     WHERE it.Notes <> '' OR it.Status IN ('Yellow', 'Red')
                     UNION ALL
                     SELECT 'Document', Id, Id, VehicleId, Title, ExpiryDate, Notes FROM Documents
                     UNION ALL
                     SELECT 'Spec', Id, Id, VehicleId, Name || ': ' || Value, NULL, '' FROM Specs WHERE Value <> ''
                     UNION ALL
                     SELECT 'Expense', Id, Id, VehicleId, CASE Title WHEN '' THEN Category ELSE Title END,
                            ExpenseDate, Category FROM Expenses
                     UNION ALL
                     SELECT 'Trip', Id, Id, VehicleId, Purpose || ' trip', TripDate, Notes FROM Trips
                     UNION ALL
                     SELECT 'Tires', Id, Id, VehicleId, 'Tires', LogDate, Notes FROM TireLogs WHERE Notes <> ''
                 ) s JOIN Vehicles v ON v.Id = s.VehicleId
                 ORDER BY s.Kind <> 'Vehicle', s.Date IS NULL, s.Date DESC`
            );
            return rows.map((row) => {
                const vehicleName = VehicleName({
                    name: row.Name,
                    year: row.Year,
                    make: row.Make,
                    model: row.Model,
                });
                return {
                    key: `${row.Kind}-${row.Id}-${row.ParentId}-${row.Title}`,
                    kind: row.Kind,
                    title: row.Title || vehicleName,
                    vehicleName,
                    date: row.Date,
                    text: [
                        row.Title,
                        row.Body,
                        row.Kind === "Vehicle"
                            ? `${row.Name} ${row.Year ?? ""} ${row.Make} ${row.Model}`
                            : vehicleName,
                    ]
                        .join(" ")
                        .toLowerCase(),
                    url: UrlFor(row),
                };
            });
        },
        [],
        "Search couldn't be loaded."
    );
