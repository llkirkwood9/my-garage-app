import { Image } from "expo-image";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Icon from "./Icon";
import PhotoViewer from "./PhotoViewer";
import Text from "./Text";
import type { Attachment } from "../../Models/Attachment";
import type { PhotoSource } from "../../Lib/Photos";
import { cx } from "../../Lib/ClassNames";

type Props = {
    label: string;
    attachments: Attachment[];
    onAdd: (source: PhotoSource) => Promise<void> | void;
    onRemove: (attachment: Attachment) => void;
    max: number;
    className?: string;
};

/**
 * A row of photo thumbnails with buttons to take or pick more. Tap a thumbnail to see it full
 * screen, where it can be removed.
 */
const PhotoStrip = ({ label, attachments, onAdd, onRemove, max, className = "" }: Props) => {
    const [viewing, setViewing] = useState<Attachment | null>(null);
    const [adding, setAdding] = useState<boolean>(false);
    const full = attachments.length >= max;

    const add = async (source: PhotoSource) => {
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
                {attachments.map((attachment) => (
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
                            onPress={() => add("camera")}
                            disabled={adding}
                        />
                        <AddTile
                            icon="fa-solid fa-images"
                            text="Library"
                            onPress={() => add("library")}
                            disabled={adding}
                        />
                    </>
                )}
            </ScrollView>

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
    onPress: () => void;
    disabled: boolean;
};

/** A dashed square that adds a photo. */
const AddTile = ({ icon, text, onPress, disabled }: TileProps) => (
    <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`Add photo from ${text.toLowerCase()}`}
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

export default PhotoStrip;
