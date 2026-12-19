import ConfirmationModal from "./ConfirmationModal";
import type { useUnsavedChanges } from "../../Hooks/UseUnsavedChanges";

type Props = {
    changes: ReturnType<typeof useUnsavedChanges>;
};

/**
 * Asks before leaving an editing screen with changes that aren't saved.
 */
const DiscardChanges = ({ changes }: Props) =>
    changes.confirming ? (
        <ConfirmationModal
            title="Discard changes?"
            message="Your changes haven't been saved."
            confirmText="Discard"
            cancelText="Keep editing"
            destructive
            onConfirm={changes.discard}
            onCancel={changes.keepEditing}
        />
    ) : null;

export default DiscardChanges;
