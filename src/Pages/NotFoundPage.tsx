import { router } from "expo-router";
import Button from "../Components/Elements/Button";
import EmptyState from "../Components/Elements/EmptyState";
import Page from "../Components/Elements/Page";
import { AsHref, Links } from "../Lib/Screens";

type Props = {
    /** What wasn't found, e.g. "That vehicle". */
    what?: string;
};

/**
 * Shown for a link to something that has been deleted, such as an old notification.
 */
const NotFoundPage = ({ what = "That page" }: Props) => (
    <Page edges={["left", "right"]}>
        <EmptyState
            icon="fa-solid fa-circle-question"
            message={`${what} isn't here any more. It may have been deleted.`}
            action={
                <Button text="Go to garage" onClick={() => router.replace(AsHref(Links.garage))} />
            }
        />
    </Page>
);

export default NotFoundPage;
