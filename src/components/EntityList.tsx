import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, View } from "react-native";

import { Glass } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { PAGE_SIZE, type CrudService, type ListParams } from "@/services/crud";
import type { EntityKey } from "@/services/registry";

type Props<Row> = {
  entity: EntityKey; // opens /detail/<entity>/<id>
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

  // reload when the screen is focused (e.g. after coming back from detail)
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
        placeholderTextColor={a(Brand.sage, 0.6)}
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
          <Glass
            style={{ marginBottom: 10 }}
            contentStyle={{ flexDirection: "row", alignItems: "center" }}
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
          </Glass>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, padding: 16 },
  search: {
    backgroundColor: a(Brand.sage, 0.1),
    borderWidth: 1,
    borderColor: a(Brand.sage, 0.28),
    color: "#EAF3EC",
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  title: { color: "#EAF3EC", fontSize: 16, fontWeight: "600" },
  sub: { color: a(Brand.sage, 0.85), marginTop: 2, fontSize: 13 },
  right: { color: Brand.sage, fontWeight: "700" },
  empty: { color: a(Brand.sage, 0.85), textAlign: "center", marginTop: 40 },
  error: { color: "#D9B8EA", marginBottom: 8 },
});
