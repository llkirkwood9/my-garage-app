import { router, Stack } from "expo-router";
import DocumentRow from "../Components/Documents/DocumentRow";
import Button from "../Components/Elements/Button";
import EmptyState from "../Components/Elements/EmptyState";
import ListSkeleton from "../Components/Elements/ListSkeleton";
import Page from "../Components/Elements/Page";
import SectionHeader from "../Components/Elements/SectionHeader";
import { useDocuments } from "../Hooks/useDocuments";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import { AsHref, Links, NEW_ID, Screens } from "../Lib/Screens";
import { VehicleName } from "../Lib/VehicleRules";
import NotFoundPage from "./NotFoundPage";

type Props = {
    vehicleId: number | null;
};

/**
 * A vehicle's documents, soonest to expire first.
 */
const DocumentsPage = ({ vehicleId }: Props) => {
    const { vehicle, documents, loading, notFound, settings, load } = useDocuments(vehicleId);
    useRefreshOnFocus(load);

    if (notFound) return <NotFoundPage what="That vehicle" />;

    const open = (documentId: number | typeof NEW_ID) =>
        router.push(AsHref(Links.document(vehicleId!, documentId)));

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.documents.title }} />
            {loading ? (
                <ListSkeleton rows={3} />
            ) : (
                <>
                    <SectionHeader
                        title={VehicleName(vehicle)}
                        actions={
                            <Button
                                text="Add"
                                icon="fa-solid fa-plus"
                                onClick={() => open(NEW_ID)}
                            />
                        }
                    />
                    {documents.length === 0 ? (
                        <EmptyState icon="fa-solid fa-file-lines" message="No documents." />
                    ) : (
                        documents.map((document) => (
                            <DocumentRow
                                key={document.id}
                                document={document}
                                settings={settings}
                                onPress={() => open(document.id!)}
                            />
                        ))
                    )}
                </>
            )}
        </Page>
    );
};

export default DocumentsPage;
