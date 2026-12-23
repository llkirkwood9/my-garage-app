import type { Attachment } from "../Models/Attachment";
import type { Expense } from "../Models/Expense";
import type { FuelLog } from "../Models/FuelLog";
import type { Inspection } from "../Models/Inspection";
import type { MaintenanceRecord } from "../Models/MaintenanceRecord";
import type { DistanceUnit } from "../Models/Settings";
import type { Spec } from "../Models/Spec";
import type { Vehicle } from "../Models/Vehicle";
import { IsPhoto } from "./FileTypes";
import { FormatCurrency, FormatDistance, FormatShortDate, Today } from "./Format";
import { CountStatuses, IsFlagged, STATUS_LOOKS } from "./InspectionRules";
import { AllCosts, CostsByCategory } from "./CostRules";
import { TotalCost, WarrantyText } from "./MaintenanceRules";
import { PhotoDataUri } from "./Photos";
import { VehicleDescription, VehicleName } from "./VehicleRules";

/**
 * Printed pages are HTML handed to the system print dialog. Photos are embedded as data, since the
 * print view can't always read files from the app's own folder.
 */

/**
 * Makes text safe to place in HTML.
 * @param text Any text.
 * @returns The escaped text, with line breaks kept.
 */
const Escape = (text?: string | number | null): string =>
    String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/\n/g, "<br />");

const STYLES = `
    @page { margin: 0.5in; }
    * { box-sizing: border-box; }
    body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #18181b; font-size: 11pt; margin: 0; }
    h1 { font-size: 20pt; margin: 0 0 2pt; }
    h2 { font-size: 13pt; margin: 18pt 0 6pt; border-bottom: 1px solid #d4d4d8; padding-bottom: 3pt; }
    .muted { color: #71717a; }
    .small { font-size: 9pt; }
    .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #18181b; padding-bottom: 6pt; margin-bottom: 10pt; }
    .facts { display: flex; flex-wrap: wrap; gap: 4pt 18pt; margin: 6pt 0; }
    .facts div span { color: #71717a; font-size: 9pt; text-transform: uppercase; letter-spacing: 0.04em; display: block; }
    table { width: 100%; border-collapse: collapse; }
    th { text-align: left; font-size: 9pt; text-transform: uppercase; color: #52525b; border-bottom: 1px solid #a1a1aa; padding: 4pt; }
    td { border-bottom: 1px solid #e4e4e7; padding: 5pt 4pt; vertical-align: top; }
    tr { page-break-inside: avoid; }
    .num { text-align: right; white-space: nowrap; }
    .record { page-break-inside: avoid; border: 1px solid #e4e4e7; border-radius: 6pt; padding: 8pt; margin-bottom: 8pt; }
    .photos { display: flex; flex-wrap: wrap; gap: 6pt; margin-top: 6pt; }
    .photos img { max-width: 48%; max-height: 3.6in; object-fit: contain; border: 1px solid #e4e4e7; border-radius: 4pt; }
    .dot { display: inline-block; width: 9pt; height: 9pt; border-radius: 50%; margin-right: 4pt; vertical-align: -1pt; }
    .pill { display: inline-block; padding: 1pt 6pt; border-radius: 8pt; color: #fff; font-size: 9pt; font-weight: 600; }
    .summary { display: flex; gap: 14pt; margin: 6pt 0 0; }
`;

/**
 * Wraps a body in the page every report shares.
 * @param title The document's title.
 * @param body The report.
 * @returns The page.
 */
const Page = (title: string, body: string): string =>
    `<!doctype html><html><head><meta charset="utf-8" /><title>${Escape(title)}</title><style>${STYLES}</style></head><body>${body}</body></html>`;

/**
 * The block at the top of every report: the vehicle and what the report is.
 * @param vehicle The vehicle.
 * @param heading What the report is.
 * @param unit Miles or kilometres.
 * @returns The header HTML.
 */
const VehicleHeader = (vehicle: Vehicle, heading: string, unit: DistanceUnit): string => {
    const facts: [string, string][] = [
        ["Vehicle", VehicleDescription(vehicle)],
        ["VIN", vehicle.vin ?? ""],
        ["Plate", vehicle.licensePlate ?? ""],
        ["Odometer", FormatDistance(vehicle.odometer, unit)],
    ];
    return `
        <div class="header">
            <div><h1>${Escape(VehicleName(vehicle))}</h1><div class="muted">${Escape(heading)}</div></div>
            <div class="muted small">Printed ${Escape(FormatShortDate(Today()))}</div>
        </div>
        <div class="facts">${facts
            .filter(([, value]) => value)
            .map(([label, value]) => `<div><span>${label}</span>${Escape(value)}</div>`)
            .join("")}</div>`;
};

/**
 * The photos for a record or item, embedded, and the names of any other files, whose pages can't be.
 * @param attachments The photos and files.
 * @returns The HTML, or empty when there are none.
 */
const Photos = async (attachments?: Attachment[]): Promise<string> => {
    const images: string[] = [];
    const files: string[] = [];
    for (const attachment of attachments ?? []) {
        if (!IsPhoto(attachment.fileName)) {
            files.push(Escape(attachment.name));
            continue;
        }
        const data = attachment.uri ? await PhotoDataUri(attachment.uri) : null;
        if (data) images.push(`<img src="${data}" />`);
    }
    const names = files.length
        ? `<div class="muted small" style="margin-top:4pt">Attached: ${files.join(", ")}</div>`
        : "";
    return names + (images.length ? `<div class="photos">${images.join("")}</div>` : "");
};

/** What goes in a vehicle's full report. */
export type ReportSections = {
    specs: boolean;
    maintenance: boolean;
    inspection: boolean;
    /** Prices, and what was spent on each category. */
    costs: boolean;
    photos: boolean;
};

/**
 * A maintenance history's table, then the notes and receipts of each record that has any.
 * @param records The records, with their receipts.
 * @param unit Miles or kilometres.
 * @param includePhotos Print the receipts' photos.
 * @param showCosts Print what each one cost.
 * @returns The HTML.
 */
const MaintenanceBody = async (
    records: MaintenanceRecord[],
    unit: DistanceUnit,
    includePhotos: boolean,
    showCosts: boolean
): Promise<string> => {
    const cost = (html: string) => (showCosts ? html : "");
    const rows = records
        .map((r) => {
            const category = r.items?.length ? "" : r.category;
            const services = (r.items ?? [])
                .map((item) => {
                    const price = showCosts ? FormatCurrency(item.costCents) : "";
                    return `<div class="muted small">${Escape(item.name)}${price ? ` - ${Escape(price)}` : ""}</div>`;
                })
                .join("");
            const warranty = WarrantyText(r, unit);
            return `<tr>
                <td>${Escape(FormatShortDate(r.serviceDate))}</td>
                <td><strong>${Escape(r.title)}</strong>${category ? `<div class="muted small">${Escape(category)}</div>` : ""}${services}${warranty ? `<div class="muted small">Warranty until ${Escape(warranty)}</div>` : ""}</td>
                <td class="num">${Escape(FormatDistance(r.odometer, unit))}</td>
                <td>${Escape(r.shop)}</td>
                ${cost(`<td class="num">${Escape(FormatCurrency(r.costCents))}</td>`)}
            </tr>`;
        })
        .join("");

    let details = "";
    for (const record of records) {
        const photos = includePhotos ? await Photos(record.attachments) : "";
        const notes = record.notes?.trim()
            ? `<div style="margin-top:4pt">${Escape(record.notes)}</div>`
            : "";
        if (!photos && !notes) continue;
        details += `<div class="record">
            <strong>${Escape(record.title)}</strong>
            <span class="muted"> - ${Escape(FormatShortDate(record.serviceDate))}</span>
            ${notes}${photos}
        </div>`;
    }

    return `
        <table>
            <thead><tr><th>Date</th><th>Service</th><th class="num">Odometer</th><th>Shop</th>${cost(`<th class="num">Cost</th>`)}</tr></thead>
            <tbody>${rows || `<tr><td colspan="5" class="muted">No maintenance recorded.</td></tr>`}</tbody>
            ${showCosts && records.length > 1 ? `<tfoot><tr><td colspan="4"><strong>Total</strong></td><td class="num"><strong>${Escape(FormatCurrency(TotalCost(records)))}</strong></td></tr></tfoot>` : ""}
        </table>
        ${details ? `<h2>Details${includePhotos ? " &amp; receipts" : ""}</h2>${details}` : ""}`;
};

/**
 * A vehicle's maintenance history: a summary table, then each record with its receipts.
 * @param vehicle The vehicle.
 * @param records The records to print, with their receipts.
 * @param unit Miles or kilometres.
 * @param includePhotos Print the receipts' photos.
 * @returns The page's HTML.
 */
export const MaintenanceReport = async (
    vehicle: Vehicle,
    records: MaintenanceRecord[],
    unit: DistanceUnit,
    includePhotos: boolean
): Promise<string> =>
    Page(
        `${VehicleName(vehicle)} maintenance`,
        VehicleHeader(
            vehicle,
            records.length === 1 ? "Maintenance record" : "Maintenance history",
            unit
        ) + (await MaintenanceBody(records, unit, includePhotos, true))
    );

/**
 * One inspection's facts, counts and items.
 * @param inspection The inspection with its items.
 * @param unit Miles or kilometres.
 * @param includePhotos Print the items' photos.
 * @returns The HTML.
 */
const InspectionBody = async (
    inspection: Inspection,
    unit: DistanceUnit,
    includePhotos: boolean
): Promise<string> => {
    const items = inspection.items ?? [];
    const counts = CountStatuses(items);
    const summary = (["Green", "Yellow", "Red", "NA"] as const)
        .map(
            (status) =>
                `<div><span class="dot" style="background:${STATUS_LOOKS[status].hex}"></span>${STATUS_LOOKS[status].label}: <strong>${counts[status]}</strong></div>`
        )
        .join("");

    let rows = "";
    for (const item of items) {
        const look = STATUS_LOOKS[item.status ?? "NA"];
        const followUp =
            IsFlagged(item.status) && item.followUpDate
                ? `<div class="muted small">${item.resolvedAt ? `Resolved ${Escape(FormatShortDate(item.resolvedAt))}` : `Follow up by ${Escape(FormatShortDate(item.followUpDate))}`}</div>`
                : "";
        const photos = includePhotos ? await Photos(item.attachments) : "";
        rows += `<tr>
            <td style="width:38%"><strong>${Escape(item.name)}</strong></td>
            <td style="width:14%"><span class="pill" style="background:${look.hex}">${Escape(look.label)}</span></td>
            <td>${Escape(item.notes)}${followUp}${photos}</td>
        </tr>`;
    }

    const facts = [
        ["Date", FormatShortDate(inspection.inspectionDate)],
        ["Odometer", FormatDistance(inspection.odometer, unit)],
        ["Inspected by", inspection.inspector ?? ""],
    ]
        .filter(([, value]) => value)
        .map(([label, value]) => `<div><span>${label}</span>${Escape(value)}</div>`)
        .join("");

    return `
        <div class="facts">${facts}</div>
        <div class="summary">${summary}</div>
        ${inspection.notes?.trim() ? `<h2>Notes</h2><div>${Escape(inspection.notes)}</div>` : ""}
        <h2>Items</h2>
        <table>
            <thead><tr><th>Item</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>`;
};

/**
 * One inspection: every item with its colour, notes and photos, and the follow-ups due.
 * @param vehicle The vehicle.
 * @param inspection The inspection with its items.
 * @param unit Miles or kilometres.
 * @param includePhotos Print the items' photos.
 * @returns The page's HTML.
 */
export const InspectionReport = async (
    vehicle: Vehicle,
    inspection: Inspection,
    unit: DistanceUnit,
    includePhotos: boolean
): Promise<string> =>
    Page(
        `${VehicleName(vehicle)} inspection ${inspection.inspectionDate}`,
        VehicleHeader(vehicle, "Vehicle inspection", unit) +
            (await InspectionBody(inspection, unit, includePhotos))
    );

/** Everything a vehicle's full report can draw on. */
type ReportData = {
    specs: Spec[];
    records: MaintenanceRecord[];
    inspection: Inspection | null;
    fuel: FuelLog[];
    expenses: Expense[];
    /** The last day repeating expenses count. */
    until: string;
};

/**
 * A table of names and values.
 * @param rows The rows.
 * @param valueClass The value cells' class.
 * @returns The HTML.
 */
const PairTable = (rows: [string, string][], valueClass = ""): string =>
    `<table><tbody>${rows
        .map(
            ([name, value]) =>
                `<tr><td>${Escape(name)}</td><td class="${valueClass}">${Escape(value)}</td></tr>`
        )
        .join("")}</tbody></table>`;

/**
 * A report on the whole vehicle, with the sections asked for.
 * @param vehicle The vehicle.
 * @param data What to draw on.
 * @param unit Miles or kilometres.
 * @param sections What goes in it. Without costs, no price shows anywhere.
 * @returns The page's HTML.
 */
export const VehicleReport = async (
    vehicle: Vehicle,
    data: ReportData,
    unit: DistanceUnit,
    sections: ReportSections
): Promise<string> => {
    let body = VehicleHeader(vehicle, "Vehicle report", unit);
    const specs = data.specs.filter((spec) => spec.value.trim());
    if (sections.specs && specs.length)
        body += `<h2>Specs &amp; parts</h2>${PairTable(specs.map(({ name, value }) => [name, value]))}`;
    if (sections.maintenance)
        body += `<h2>Maintenance</h2>${await MaintenanceBody(data.records, unit, sections.photos, sections.costs)}`;
    if (sections.inspection && data.inspection)
        body += `<h2>Latest inspection</h2>${await InspectionBody(data.inspection, unit, sections.photos)}`;
    if (sections.costs) {
        const costs = CostsByCategory(
            AllCosts(data.records, data.fuel, data.expenses, data.until),
            ""
        );
        const rows = costs.map(({ category, costCents }): [string, string] => [
            category,
            FormatCurrency(costCents),
        ]);
        if (rows.length)
            body += `<h2>Costs</h2>${PairTable([...rows, ["Total", FormatCurrency(TotalCost(costs))]], "num")}`;
    }
    return Page(`${VehicleName(vehicle)} report`, body);
};
