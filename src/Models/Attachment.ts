/** What a photo is attached to. */
export type AttachmentOwner = "Maintenance" | "InspectionItem";

/** A photo kept on the device: a receipt, or a picture of an inspection item. */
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
