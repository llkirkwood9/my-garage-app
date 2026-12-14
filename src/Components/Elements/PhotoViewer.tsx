import { Image } from "expo-image";
import { Modal as NativeModal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Icon from "./Icon";
import Text from "./Text";

type Props = {
    uri: string;
    onClose: () => void;
    /** Offers a remove button when given. */
    onRemove?: () => void;
};

/**
 * One photo full screen on black, to read a receipt or look closely at a worn part.
 */
const PhotoViewer = ({ uri, onClose, onRemove }: Props) => {
    const insets = useSafeAreaInsets();
    return (
        <NativeModal visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
            <View className="flex-1 bg-black">
                <Image
                    source={{ uri }}
                    style={{ flex: 1 }}
                    contentFit="contain"
                    accessibilityLabel="Photo"
                />
                <View
                    className="absolute inset-x-0 top-0 flex-row justify-between px-3"
                    style={{ paddingTop: insets.top + 8 }}
                >
                    <Pressable
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel="Close"
                        className="h-12 w-12 items-center justify-center rounded-full bg-black/60"
                    >
                        <Icon icon="fa-solid fa-xmark" className="text-xl text-white" />
                    </Pressable>
                    {onRemove && (
                        <Pressable
                            onPress={onRemove}
                            accessibilityRole="button"
                            accessibilityLabel="Remove photo"
                            className="h-12 flex-row items-center gap-2 rounded-full bg-black/60 px-4"
                        >
                            <Icon icon="fa-solid fa-trash" className="text-red-400" />
                            <Text className="font-semibold text-red-300">Remove</Text>
                        </Pressable>
                    )}
                </View>
            </View>
        </NativeModal>
    );
};

export default PhotoViewer;
