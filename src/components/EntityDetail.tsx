import { PAGE_SIZE, type CrudService, type ListParams } from "@/services/crud";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import {
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

type Props<Row> = {
  service: CrudService<Row, any>;
  filters?: ListParams["filters"];
  title: (r: Row) => string;
  subtitle?: (r: Row) => string;
  right?: (r: Row) => string;
  href: (id: string) => Href;
};

export default function EntityList<Row>({
  service,
  filters,
  title,
  subtitle,
  right,
  href,
}: Props<Row>) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const filterKey = JSON.stringify(filters ?? {});

  const fetchPage = async (from: number, reset: boolean) => {
    setLoading(true);
    setError("");
    try {
      const data = await service.list({
        search,
        filters,
        from,
        to: from + PAGE_SIZE - 1,
      });
      setRows((prev) => (reset ? data : [...prev, ...data]));
      setDone(data.length < PAGE_SIZE);
    } catch (e: any) {
      setError(e.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // reload every time the screen is focused (e.g. after editing/deleting)
  useFocusEffect(
    useCallback(() => {
      fetchPage(0, true);
    }, [filterKey, search]),
  );

  return (
    <View style={s.wrap}>
      <TextInput
        style={s.search}
        placeholder="Search..."
        placeholderTextColor="#94a3b8"
        value={search}
        onChangeText={setSearch}
      />
      {!!error && <Text style={s.error}>{error}</Text>}
      <FlatList
        data={rows}
        keyExtractor={(r: any) => String(r[service.pk])}
        onEndReached={() => !loading && !done && fetchPage(rows.length, false)}
        onEndReachedThreshold={0.4}
        onRefresh={() => fetchPage(0, true)}
        refreshing={loading && rows.length === 0}
        ListEmptyComponent={
          !loading ? <Text style={s.empty}>Nothing here yet.</Text> : null
        }
        renderItem={({ item }: { item: any }) => (
          <Pressable
            style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
            onPress={() => router.push(href(String(item[service.pk])))}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{title(item)}</Text>
              {subtitle && <Text style={s.sub}>{subtitle(item)}</Text>}
            </View>
            {right && <Text style={s.right}>{right(item)}</Text>}
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#0f172a", padding: 16 },
  search: {
    backgroundColor: "#1e293b",
    color: "#fff",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1e293b",
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  title: { color: "#fff", fontSize: 16, fontWeight: "600" },
  sub: { color: "#94a3b8", marginTop: 2, fontSize: 13 },
  right: { color: "#fff", fontWeight: "700" },
  empty: { color: "#94a3b8", textAlign: "center", marginTop: 40 },
  error: { color: "#f87171", marginBottom: 8 },
});
