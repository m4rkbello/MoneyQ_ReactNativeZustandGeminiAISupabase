import { router, useFocusEffect, type Href } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";

import { ListRow } from "@/components/crud/ListRow";
import { SearchBar } from "@/components/crud/SearchBar";
import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { useDebounce } from "@/hooks/use-debounce";
import type { CrudModule } from "@/modules/types";
import { useLabelOf, useRefs } from "@/stores";

export function CrudList({ mod }: { mod: CrudModule }) {
  const c = useBrand();
  const useStore = mod.useStore;
  const items = useStore((s) => s.items);
  const loading = useStore((s) => s.loading);
  const refreshing = useStore((s) => s.refreshing);
  const loadingMore = useStore((s) => s.loadingMore);
  const error = useStore((s) => s.error);

  const [text, setText] = useState("");
  const q = useDebounce(text.trim());
  const labelOf = useLabelOf();
  const loadRefs = useRefs((s) => s.load);
  const pk = mod.pk ?? "id";

  // Fetch whenever this screen is focused (e.g. coming back from the form).
  useFocusEffect(
    useCallback(() => {
      const s = useStore.getState();
      void s.fetch(s.items.length ? "silent" : "initial");
      void loadRefs(mod.fields);
    }, [useStore, loadRefs, mod]),
  );

  // Server-side search (debounced).
  useEffect(() => {
    const s = useStore.getState();
    if (mod.search === "server" && q !== s.query) s.setQuery(q);
  }, [q, mod, useStore]);

  // Client-side search for tables with no text columns.
  const visible = useMemo(() => {
    if (mod.search !== "client" || !q || !mod.searchText) return items;
    const needle = q.toLowerCase();
    return items.filter((r) =>
      mod.searchText!(r, labelOf).toLowerCase().includes(needle),
    );
  }, [items, q, mod, labelOf]);

  const open = (id: string) => router.push(`/crud/${mod.table}/${id}` as Href);

  const confirmDelete = (id: string) =>
    Alert.alert(
      `Delete ${mod.singular.toLowerCase()}?`,
      "This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            useStore
              .getState()
              .remove(id)
              .catch((e: Error) => Alert.alert("Could not delete", e.message)),
        },
      ],
    );

  const onLongPress = (id: string) => {
    if (mod.canDelete === false) return;
    const buttons: any[] = [{ text: "Cancel", style: "cancel" }];
    if (mod.canEdit !== false)
      buttons.unshift({ text: "Edit", onPress: () => open(id) });
    buttons.unshift({
      text: "Delete",
      style: "destructive",
      onPress: () => confirmDelete(id),
    });
    Alert.alert(mod.singular, undefined, buttons);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      {mod.search !== "none" && (
        <SearchBar
          value={text}
          onChangeText={setText}
          placeholder={mod.searchPlaceholder}
        />
      )}
      {!!error && <Text style={{ color: c.error, margin: 16 }}>{error}</Text>}

      {loading && !items.length ? (
        <ActivityIndicator color={c.focus} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(r) => String(r[pk])}
          contentContainerStyle={[
            { padding: 16, paddingBottom: 100, gap: 10 },
            contentWidth,
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={c.focus}
              onRefresh={() => useStore.getState().fetch("refresh")}
            />
          }
          onEndReached={() => useStore.getState().loadMore()}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            <Text
              style={{
                color: c.placeholder,
                textAlign: "center",
                marginTop: 40,
              }}
            >
              {q ? "No results." : `No ${mod.title.toLowerCase()} yet.`}
            </Text>
          }
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={c.focus} /> : null
          }
          renderItem={({ item }) => {
            const id = String(item[pk]);
            return (
              <ListRow
                title={mod.rowTitle(item)}
                subtitle={mod.rowSubtitle?.(item, labelOf)}
                right={mod.rowRight?.(item)}
                onPress={mod.canEdit === false ? undefined : () => open(id)}
                onLongPress={() => onLongPress(id)}
              />
            );
          }}
        />
      )}

      {mod.canCreate !== false && (
        <Pressable
          onPress={() => open("new")}
          style={{
            position: "absolute",
            right: 20,
            bottom: 28,
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: c.button,
            alignItems: "center",
            justifyContent: "center",
            elevation: 4,
          }}
        >
          <Text style={{ color: c.buttonText, fontSize: 30, marginTop: -2 }}>
            +
          </Text>
        </Pressable>
      )}
    </View>
  );
}
