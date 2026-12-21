import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Attachment } from "../Models/Attachment";
import type { Vehicle } from "../Models/Vehicle";
import { AddMonths, Today } from "../Lib/Format";
import { Limits } from "../Lib/Limits";
import { AddAttachments } from "../Lib/Attachments";
import type { AttachmentSource } from "../Lib/Attachments";
import { DeletePhotoFiles } from "../Lib/Photos";
import { AsHref, Links } from "../Lib/Screens";
import { Toast } from "../Lib/Toast";
import { DeleteDocument, GetDocument, SaveDocument } from "../Services/DocumentServices";
import { GetVehicle } from "../Services/VehicleServices";
import { useUnsavedChanges } from "./UseUnsavedChanges";

/** The document as typed. The date is kept while "Expires" is off, in case it is turned back on. */
export type DocumentForm = {
    title: string;
    notes: string;
    expires: boolean;
    expiryDate: string;
    attachments: Attachment[];
};

/**
 * A new document's form: one that expires in a year.
 * @returns The form.
 */
const Blank = (): DocumentForm => ({
    title: "",
    notes: "",
    expires: true,
    expiryDate: AddMonths(Today(), 12),
    attachments: [],
});

/**
 * The document screen: one document's details and photos, new or existing.
 * @param vehicleId The vehicle.
 * @param documentId The document, or null for a new one.
 * @returns The form, loading state, and actions.
 */
export const useDocumentEditor = (vehicleId: number | null, documentId: number | null) => {
    const [vehicle, setVehicle] = useState<Vehicle | null>(null);
    const [form, setForm] = useState<DocumentForm>(Blank);
    const [initial, setInitial] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [notFound, setNotFound] = useState<boolean>(false);
    // Photos and files added since the screen opened and not saved yet; removing one deletes its file.
    const unsaved = useRef<Set<string>>(new Set());
    const unsavedChanges = useUnsavedChanges(initial !== null && JSON.stringify(form) !== initial);

    /**
     * Reads the vehicle and, for an existing document, the document.
     */
    const load = useCallback(async () => {
        const found = vehicleId ? await GetVehicle(vehicleId) : null;
        const document = found && documentId ? await GetDocument(documentId) : null;
        setVehicle(found);
        if (!found || (documentId && document?.vehicleId !== vehicleId)) {
            setNotFound(true);
        } else {
            const blank = Blank();
            const start = document
                ? {
                      title: document.title ?? "",
                      notes: document.notes ?? "",
                      expires: Boolean(document.expiryDate),
                      expiryDate: document.expiryDate ?? blank.expiryDate,
                      attachments: document.attachments ?? [],
                  }
                : blank;
            setForm(start);
            setInitial(JSON.stringify(start));
        }
        setLoading(false);
    }, [vehicleId, documentId]);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * Changes one field.
     * @param field The field.
     * @param value Its new value.
     */
    const setField = <K extends keyof DocumentForm>(field: K, value: DocumentForm[K]) =>
        setForm((current) => ({ ...current, [field]: value }));

    /**
     * Adds photos or files from the camera, library or files.
     * @param source Camera, library or files.
     */
    const addAttachments = async (source: AttachmentSource) => {
        const added = await AddAttachments(source, Limits.attachments - form.attachments.length);
        added.forEach((attachment) => unsaved.current.add(attachment.fileName!));
        if (added.length)
            setForm((current) => ({
                ...current,
                attachments: [...current.attachments, ...added],
            }));
    };

    /**
     * Takes a photo or file off the document; a saved one's file goes when the document is saved.
     * @param attachment The photo or file.
     */
    const removeAttachment = (attachment: Attachment) => {
        if (attachment.fileName && unsaved.current.has(attachment.fileName)) {
            unsaved.current.delete(attachment.fileName);
            DeletePhotoFiles([attachment.fileName]);
        }
        setForm((current) => ({
            ...current,
            attachments: current.attachments.filter((a) => a.fileName !== attachment.fileName),
        }));
    };

    /**
     * Goes back to the list.
     */
    const leave = () => {
        unsavedChanges.allowLeaving();
        if (router.canGoBack()) router.back();
        else if (vehicleId) router.replace(AsHref(Links.documents(vehicleId)));
    };

    /**
     * Saves the document and goes back.
     */
    const save = async () => {
        if (!vehicleId) return;
        setSaving(true);
        const saved = await SaveDocument({
            id: documentId ?? undefined,
            vehicleId,
            title: form.title,
            notes: form.notes,
            expiryDate: form.expires ? form.expiryDate : null,
            attachments: form.attachments,
        });
        setSaving(false);
        if (!saved) return;
        unsaved.current.clear();
        Toast.Success("Document saved.");
        leave();
    };

    /**
     * Deletes the document and goes back.
     */
    const deleteDocument = async () => {
        if (!documentId || !(await DeleteDocument(documentId))) return;
        Toast.Success("Document deleted.");
        leave();
    };

    return {
        vehicle,
        form,
        loading,
        saving,
        notFound,
        unsavedChanges,
        isNew: !documentId,
        setField,
        addAttachments,
        removeAttachment,
        save,
        deleteDocument,
    };
};
