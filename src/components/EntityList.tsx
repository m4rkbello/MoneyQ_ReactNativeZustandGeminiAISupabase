import { PAGE_SIZE, type CrudService, type ListParams } from "@/services/crud";
import type { EntityKey } from "@/services/registry";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type Props<Row> = {
  entity: EntityKey; // used to open /detail/<entity>/<id>
  service: CrudService<Row, any>;
  filters?: ListParams["filters"];
  title: (r: Row) => string;
  subtitle?: (r: Row) => string;
  right?: (r: Row) => string;
};

export default function EntityList<Row>({
  entity,
  service,
  filters,
  title,
  subtitle,
  right,
}: Props<Row>) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const reqId = useRef(0);
  const busy = useRef(false);
  const filterKey = JSON.stringify(filters ?? {});

  const dedupe = (list: Row[]) => {
    const m = new Map<string, Row>();
    for (const r of list) m.set(String((r as any)[service.pk]), r);
    return [...m.values()];
  };

  const fetchPage = async (from: number, reset: boolean) => {
    if (busy.current && !reset) return; // don't paginate while loading
    const id = ++reqId.current;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const data = await service.list({
        search,
        filters,
        from,
        to: from + PAGE_SIZE - 1,
      });
      if (id !== reqId.current) return; // a newer request replaced this one
      setRows((prev) => dedupe(reset ? data : [...prev, ...data]));
      setDone(data.length < PAGE_SIZE);
    } catch (e: any) {
      if (id === reqId.current) setError(e.message ?? "Something went wrong");
    } finally {
      if (id === reqId.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  };

  // reload when the screen is focused (after coming back from detail)
  useFocusEffect(
    useCallback(() => {
      fetchPage(0, true);
      // eslint-disable-next-line react-hooks/exhaustive-deps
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
        onEndReached={() => {
          if (rows.length > 0 && !done) fetchPage(rows.length, false);
        }}
        onEndReachedThreshold={0.4}
        onRefresh={() => fetchPage(0, true)}
        refreshing={loading && rows.length === 0}
        ListEmptyComponent={
          !loading ? <Text style={s.empty}>Nothing here yet.</Text> : null
        }
        renderItem={({ item }: { item: any }) => (
          <Pressable
            style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}
            onPress={() =>
              router.push({
                pathname: "/detail/[entity]/[id]",
                params: { entity, id: String(item[service.pk]) },
              })
            }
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
  wrap: { flex: 1, padding: 16 },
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
