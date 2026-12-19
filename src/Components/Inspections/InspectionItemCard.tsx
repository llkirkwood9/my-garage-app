import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import Button from "../Elements/Button";
import Card from "../Elements/Card";
import Icon from "../Elements/Icon";
import IconButton from "../Elements/IconButton";
import PhotoStrip from "../Elements/PhotoStrip";
import StatusPicker from "../Elements/StatusPicker";
import Text from "../Elements/Text";
import TextArea from "../Elements/TextArea";
import TextField from "../Elements/TextField";
import ToggleRow from "../Elements/ToggleRow";
import type { ItemDraft } from "../../Hooks/useInspectionEditor";
import type { Attachment } from "../../Models/Attachment";
import type { InspectionStatus } from "../../Models/Inspection";
import type { Settings } from "../../Models/Settings";
import { cx } from "../../Lib/ClassNames";
import { AddDays, FormatShortDate, ParseWholeNumber, Today } from "../../Lib/Format";
import { FollowUpDaysFor, IsFlagged } from "../../Lib/InspectionRules";
import { Limits } from "../../Lib/Limits";
import type { PhotoSource } from "../../Lib/Photos";

type Props = {
    item: ItemDraft;
    inspectionDate: string;
    settings: Required<Settings>;
    onChange: (changes: Partial<ItemDraft>) => void;
    onStatus: (status: InspectionStatus) => void;
    onAddPhotos: (source: PhotoSource) => Promise<void>;
    onRemovePhoto: (attachment: Attachment) => void;
    onRemove: () => void;
    /** Opens a maintenance record for fixing it; only for an item that has been saved. */
    onLogRepair?: () => void;
};

/**
 * One inspection item: its name and colour, and - opened, or whenever it is yellow or red - its
 * notes, photos and follow-up reminder.
 */
const InspectionItemCard = ({
    item,
    inspectionDate,
    settings,
    onChange,
    onStatus,
    onAddPhotos,
    onRemovePhoto,
    onRemove,
    onLogRepair,
}: Props) => {
    const flagged = IsFlagged(item.status);
    const [open, setOpen] = useState<boolean>(false);
    const showDetails =
        open || flagged || Boolean(item.notes) || (item.attachments?.length ?? 0) > 0;

    const typedDays = ParseWholeNumber(item.followUpText);
    const days = FollowUpDaysFor(
        {
            ...item,
            followUpDays: typedDays !== null && !Number.isNaN(typedDays) ? typedDays : null,
        },
        settings
    );
    const defaultDays =
        item.status === "Red" ? settings.redFollowUpDays : settings.yellowFollowUpDays;

    return (
        <Card
            className={cx(
                "gap-3",
                item.status === "Red" && "border-l-4 border-red-600",
                item.status === "Yellow" && "border-l-4 border-amber-500"
            )}
        >
            <View className="flex-row items-center gap-2">
                <TextInput
                    value={item.name}
                    onChangeText={(name) => onChange({ name })}
                    maxLength={Limits.itemName}
                    accessibilityLabel="Item name"
                    className="min-h-[44px] flex-1 text-base font-semibold text-zinc-900 dark:text-zinc-100"
                />
                <Pressable
                    onPress={() => setOpen(!open)}
                    accessibilityRole="button"
                    accessibilityLabel={
                        showDetails ? "Hide notes and photos" : "Add notes or photos"
                    }
                    className="h-10 flex-row items-center gap-1 rounded-lg px-2 active:bg-zinc-100 dark:active:bg-zinc-700"
                >
                    <Icon icon="fa-solid fa-camera" className="text-sm text-zinc-500" />
                    {(item.attachments?.length ?? 0) > 0 && (
                        <Text className="text-xs text-zinc-500">{item.attachments!.length}</Text>
                    )}
                    <Icon icon="fa-solid fa-pen" className="ml-1 text-sm text-zinc-500" />
                </Pressable>
                <IconButton
                    icon="fa-solid fa-trash"
                    label={`Remove ${item.name}`}
                    onPress={onRemove}
                    danger
                />
            </View>

            <StatusPicker
                value={item.status ?? "NA"}
                onChange={onStatus}
                itemName={item.name ?? "Item"}
            />

            {showDetails && (
                <View className="gap-3">
                    <TextArea
                        label="Notes"
                        value={item.notes ?? ""}
                        onChange={(notes) => onChange({ notes })}
                        maxLength={Limits.notes}
                        placeholder={flagged ? "What's wrong, measurements, quotes..." : undefined}
                    />
                    <PhotoStrip
                        label="Photos"
                        attachments={item.attachments ?? []}
                        onAdd={onAddPhotos}
                        onRemove={onRemovePhoto}
                        max={Limits.photos}
                    />
                    {flagged && (
                        <View className="gap-2 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
                            <View className="flex-row items-end gap-3">
                                <TextField
                                    label="Remind me after (days)"
                                    value={item.followUpText}
                                    onChange={(followUpText) => onChange({ followUpText })}
                                    inputMode="numeric"
                                    placeholder={String(defaultDays)}
                                    className="w-44"
                                />
                                <Text className="mb-3 flex-1 text-sm text-zinc-600 dark:text-zinc-300">
                                    {days
                                        ? `On ${FormatShortDate(AddDays(inspectionDate, days))}`
                                        : ""}
                                </Text>
                            </View>
                            <ToggleRow
                                label="Dealt with"
                                value={Boolean(item.resolvedAt)}
                                onChange={(resolved) =>
                                    onChange({ resolvedAt: resolved ? Today() : null })
                                }
                            />
                            {onLogRepair && !item.resolvedAt && (
                                <Button
                                    text="Log repair"
                                    icon="fa-solid fa-wrench"
                                    onClick={onLogRepair}
                                />
                            )}
                        </View>
                    )}
                </View>
            )}
        </Card>
    );
};

export default InspectionItemCard;
