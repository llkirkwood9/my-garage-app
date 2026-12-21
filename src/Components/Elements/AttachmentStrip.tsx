import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Icon from "./Icon";
import IconButton from "./IconButton";
import PhotoViewer from "./PhotoViewer";
import Text from "./Text";
import type { Attachment } from "../../Models/Attachment";
import { OpenAttachment } from "../../Lib/Attachments";
import type { AttachmentSource } from "../../Lib/Attachments";
import { cx } from "../../Lib/ClassNames";
import { FileIcon, IsPhoto } from "../../Lib/FileTypes";

type Props = {
    label: string;
    attachments: Attachment[];
    onAdd: (source: AttachmentSource) => Promise<void> | void;
    onRemove: (attachment: Attachment) => void;
    max: number;
    className?: string;
};

/**
 * A row of photo thumbnails with buttons to add photos or files, then any files by name. Tap a
 * thumbnail to see it full screen, where it can be removed, or a file to open it.
 */
const AttachmentStrip = ({ label, attachments, onAdd, onRemove, max, className = "" }: Props) => {
    const [viewing, setViewing] = useState<Attachment | null>(null);
    const [adding, setAdding] = useState<boolean>(false);
    const photos = attachments.filter((a) => IsPhoto(a.fileName));
    const files = attachments.filter((a) => !IsPhoto(a.fileName));
    const full = attachments.length >= max;

    const add = async (source: AttachmentSource) => {
        setAdding(true);
        await onAdd(source);
        setAdding(false);
    };

    return (
        <View className={cx("gap-1", className)}>
            <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {label}
                {attachments.length > 0 && ` (${attachments.length})`}
            </Text>
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
            >
                {photos.map((attachment) => (
                    <Pressable
                        key={attachment.fileName}
                        onPress={() => setViewing(attachment)}
                        accessibilityRole="imagebutton"
                        accessibilityLabel="Open photo"
                        className="h-24 w-24 overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-700"
                    >
                        <Image
                            source={{ uri: attachment.uri }}
                            style={{ width: 96, height: 96 }}
                            contentFit="cover"
                        />
                    </Pressable>
                ))}
                {!full && (
                    <>
                        <AddTile
                            icon="fa-solid fa-camera"
                            text="Camera"
                            label="Add photo from camera"
                            onPress={() => add("camera")}
                            disabled={adding}
                        />
                        <AddTile
                            icon="fa-solid fa-images"
                            text="Library"
                            label="Add photo from library"
                            onPress={() => add("library")}
                            disabled={adding}
                        />
                        <AddTile
                            icon="fa-solid fa-file-arrow-up"
                            text="File"
                            label="Add file"
                            onPress={() => add("files")}
                            disabled={adding}
                        />
                    </>
                )}
            </ScrollView>

            {files.map((attachment) => (
                <View
                    key={attachment.fileName}
                    className="mt-1 flex-row items-center rounded-xl bg-zinc-100 dark:bg-zinc-900"
                >
                    <Pressable
                        onPress={() => OpenAttachment(attachment)}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${attachment.name}`}
                        className="min-h-[48px] flex-1 flex-row items-center gap-3 rounded-xl px-3 active:bg-zinc-200 dark:active:bg-zinc-700"
                    >
                        <Icon
                            icon={FileIcon(attachment.fileName)}
                            className="text-lg text-zinc-500 dark:text-zinc-400"
                        />
                        <Text className="flex-1" numberOfLines={1}>
                            {attachment.name}
                        </Text>
                    </Pressable>
                    <IconButton
                        icon="fa-solid fa-trash"
                        label={`Remove ${attachment.name}`}
                        onPress={() => onRemove(attachment)}
                        danger
                        className="h-12 w-12"
                    />
                </View>
            ))}

            {viewing?.uri && (
                <PhotoViewer
                    uri={viewing.uri}
                    onClose={() => setViewing(null)}
                    onRemove={() => {
                        onRemove(viewing);
                        setViewing(null);
                    }}
                />
            )}
        </View>
    );
};

type TileProps = {
    icon: string;
    text: string;
    /** What a screen reader says. */
    label: string;
    onPress: () => void;
    disabled: boolean;
};

/** A dashed square that adds a photo or file. */
const AddTile = ({ icon, text, label, onPress, disabled }: TileProps) => (
    <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        className={cx(
            "h-24 w-24 items-center justify-center gap-1 rounded-xl border-2 border-dashed border-zinc-300",
            "active:bg-zinc-100 dark:border-zinc-600 dark:active:bg-zinc-800",
            disabled && "opacity-50"
        )}
    >
        <Icon icon={icon} className="text-xl text-green-700 dark:text-green-400" />
        <Text className="text-xs font-semibold text-green-700 dark:text-green-400">{text}</Text>
    </Pressable>
);

export default AttachmentStrip;
