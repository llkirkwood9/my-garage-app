import { Stack, router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import Badge from "../Components/Elements/Badge";
import Card from "../Components/Elements/Card";
import EmptyState from "../Components/Elements/EmptyState";
import Page from "../Components/Elements/Page";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import { useRefreshOnFocus } from "../Hooks/UseRefreshOnFocus";
import { FormatShortDate } from "../Lib/Format";
import { AsHref, Screens } from "../Lib/Screens";
import { SearchItems } from "../Lib/SearchRules";
import type { SearchItem } from "../Lib/SearchRules";
import { GetSearchItems } from "../Services/SearchServices";

/**
 * Finds anything logged for any vehicle, archived ones included. Tap a result to open it.
 */
const SearchPage = () => {
    const [items, setItems] = useState<SearchItem[]>([]);
    const [search, setSearch] = useState<string>("");

    const load = useCallback(async () => setItems(await GetSearchItems()), []);
    useEffect(() => {
        load();
    }, [load]);
    useRefreshOnFocus(load);

    const results = SearchItems(items, search);

    return (
        <Page edges={["left", "right"]}>
            <Stack.Screen options={{ title: Screens.search.title }} />
            <TextField
                label="Search"
                value={search}
                onChange={setSearch}
                autoCapitalize="none"
                autoFocus
            />
            {search.trim() && results.length === 0 ? (
                <EmptyState icon="fa-solid fa-magnifying-glass" message="No matches." />
            ) : (
                <View className="gap-3">
                    {results.map((item) => (
                        <Card
                            key={item.key}
                            onPress={() => router.push(AsHref(item.url))}
                            label={`${item.kind}, ${item.title}`}
                            className="flex-row items-center gap-3"
                        >
                            <View className="flex-1 gap-0.5">
                                <Text className="text-base font-semibold" numberOfLines={2}>
                                    {item.title}
                                </Text>
                                <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                                    {[
                                        item.kind === "Vehicle" ? "" : item.vehicleName,
                                        FormatShortDate(item.date),
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                </Text>
                            </View>
                            <Badge text={item.kind} />
                        </Card>
                    ))}
                </View>
            )}
        </Page>
    );
};

export default SearchPage;
