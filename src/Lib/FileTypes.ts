/** A kind of file, besides photos, that can be attached. */
type FileType = {
    /** Its types as pickers report them, the usual one first. */
    mimeTypes: string[];
    icon: string;
};

const WORD_ICON = "fa-solid fa-file-word";
const EXCEL_ICON = "fa-solid fa-file-excel";
const TEXT_ICON = "fa-solid fa-file-lines";

/**
 * What can be attached besides photos, by extension. Web pages and other files that can run code
 * are left out on purpose: a browser would open them as part of the app.
 */
const FILE_TYPES: Record<string, FileType> = {
    pdf: { mimeTypes: ["application/pdf"], icon: "fa-solid fa-file-pdf" },
    doc: { mimeTypes: ["application/msword"], icon: WORD_ICON },
    docx: {
        mimeTypes: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
        icon: WORD_ICON,
    },
    rtf: { mimeTypes: ["application/rtf", "text/rtf"], icon: WORD_ICON },
    xls: { mimeTypes: ["application/vnd.ms-excel"], icon: EXCEL_ICON },
    xlsx: {
        mimeTypes: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
        icon: EXCEL_ICON,
    },
    csv: { mimeTypes: ["text/csv", "text/comma-separated-values"], icon: EXCEL_ICON },
    txt: { mimeTypes: ["text/plain"], icon: TEXT_ICON },
};

/** Everything the file picker offers: those, and pictures, which are kept as photos. */
export const PICKABLE_TYPES = [
    "image/*",
    ...Object.values(FILE_TYPES).flatMap((type) => type.mimeTypes),
];

/** A kept file's name as the app makes them; anything else could point outside its folder. */
export const KEPT_NAME = new RegExp(`^[\\w-]+\\.(?:jpg|${Object.keys(FILE_TYPES).join("|")})$`);

/**
 * A file name's extension.
 * @param name The name.
 * @returns The extension in lower case, without the dot; empty when there is none.
 */
const ExtensionOf = (name: string): string => /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? "";

/**
 * Works out what a picked file is, from its name or else from the type the picker gave.
 * @param name Its name.
 * @param mimeType Its type, when known.
 * @returns The extension to keep it under, or null when it can't be attached.
 */
export const KeptExtension = (name: string, mimeType?: string): string | null => {
    const extension = ExtensionOf(name);
    if (extension in FILE_TYPES) return extension;
    const match = Object.entries(FILE_TYPES).find(([, type]) =>
        type.mimeTypes.includes(mimeType ?? "")
    );
    return match?.[0] ?? null;
};

/**
 * Whether a picked file is a picture.
 * @param name Its name.
 * @param mimeType Its type, when known.
 * @returns True for a picture.
 */
export const IsPicture = (name: string, mimeType?: string): boolean =>
    mimeType
        ? mimeType.startsWith("image/") && mimeType !== "image/svg+xml"
        : ["jpg", "jpeg", "png", "heic", "heif", "webp", "gif"].includes(ExtensionOf(name));

/**
 * Whether a kept file is a photo; they are all kept as JPEGs.
 * @param fileName The name kept in the database.
 * @returns True for a photo.
 */
export const IsPhoto = (fileName?: string): boolean => ExtensionOf(fileName ?? "") === "jpg";

/**
 * A kept file's type.
 * @param fileName The name kept in the database.
 * @returns The MIME type.
 */
export const MimeTypeOf = (fileName: string): string =>
    IsPhoto(fileName)
        ? "image/jpeg"
        : (FILE_TYPES[ExtensionOf(fileName)]?.mimeTypes[0] ?? "application/octet-stream");

/**
 * The icon for a kept file.
 * @param fileName The name kept in the database.
 * @returns The icon.
 */
export const FileIcon = (fileName?: string): string =>
    FILE_TYPES[ExtensionOf(fileName ?? "")]?.icon ?? TEXT_ICON;
