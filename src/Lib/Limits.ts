/** Longest text each field takes; the editors' fields and the services' checks both use these. */
export const Limits = {
    name: 80,
    make: 40,
    model: 40,
    trim: 40,
    vin: 17,
    licensePlate: 15,
    title: 100,
    category: 40,
    shop: 100,
    inspector: 80,
    itemName: 60,
    notes: 2000,
    specName: 60,
    specValue: 200,
    /** Highest odometer reading the app accepts. */
    odometer: 9_999_999,
    /** Highest cost, in cents ($1,000,000). */
    costCents: 100_000_000,
    /** Largest fill-up, in thousandths of a gallon or litre. */
    volumeMilli: 1_000_000,
    /** Longest follow-up, repeat or lead time in days or months. */
    days: 3650,
    months: 240,
    /** Services on one maintenance record. */
    services: 30,
    /** Deepest tread, in tenths, and highest tire pressure. */
    tread: 400,
    pressure: 1000,
    /** Photos and files on one record, inspection item or document. */
    attachments: 20,
    /** Largest file that can be attached. */
    fileBytes: 25 * 1024 * 1024,
};
