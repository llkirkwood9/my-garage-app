/** What a photo is attached to. */
export type AttachmentOwner = "Maintenance" | "InspectionItem" | "Document";

/** A photo or file kept on the device, on a receipt, an inspection item or a document. */
export type Attachment = {
    id?: number;
    ownerType?: AttachmentOwner;
    ownerId?: number;
    /** The file's name in the app's photo folder. */
    fileName?: string;
    /** The name it was picked under; empty for photos. */
    name?: string;
    /** The file on the device; returned, not saved. */
    uri?: string;
    createdAt?: string;
};
