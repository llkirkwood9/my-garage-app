/** What a photo is attached to. */
export type AttachmentOwner = "Maintenance" | "InspectionItem" | "Document";

/** A photo kept on the device: a receipt, an inspection item or a document. */
export type Attachment = {
    id?: number;
    ownerType?: AttachmentOwner;
    ownerId?: number;
    /** The file's name in the app's photo folder. */
    fileName?: string;
    /** The file on the device; returned, not saved. */
    uri?: string;
    createdAt?: string;
};
