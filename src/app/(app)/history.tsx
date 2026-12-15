import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { Background, Glass, ScreenHeader } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { contentWidth } from "@/constants/layout";
import { supabase } from "@/lib/supabase";

type AuditLog = {
  id: string;
  table_name: string;
  action: "INSERT" | "UPDATE" | "DELETE";
  old_data: Record<string, any> | null;
  new_data: Record<string, any> | null;
  created_at: string;
};

const ACTION_LABEL: Record<AuditLog["action"], string> = {
  INSERT: "ADDED",
  UPDATE: "UPDATED",
  DELETE: "DELETED",
};

function formatTable(name: string) {
  return name.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function summarize(log: AuditLog) {
  const row = log.new_data ?? log.old_data ?? {};
  const label = row.name ?? row.person ?? row.note ?? row.type ?? "";
  const amount =
    row.amount ?? row.monthly_limit ?? row.target ?? row.principal ?? null;

  if (label && amount != null)
    return `${label} · ₱${Number(amount).toLocaleString()}`;
  if (amount != null) return `₱${Number(amount).toLocaleString()}`;
  if (label) return String(label);
  return "Record updated";
}

export default function History() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("audit_logs")
      .select("id, table_name, action, old_data, new_data, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) setError(error.message);
    else setLogs((data as AuditLog[]) ?? []);

    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <ScreenHeader title="History" subtitle="Recent activity log" />

      {!!error && <Text style={s.error}>{error}</Text>}

      {loading && logs.length === 0 ? (
        <ActivityIndicator color={Brand.sage} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            { padding: 16, paddingBottom: 100, gap: 10 },
            contentWidth,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={Brand.sage}
            />
          }
          ListEmptyComponent={
            <Text style={s.empty}>No activity recorded yet.</Text>
          }
          renderItem={({ item }) => (
            <Glass blur={false} contentStyle={{ gap: 4 }}>
              <View style={s.row}>
                <Text style={s.badge}>{ACTION_LABEL[item.action]}</Text>
                <Text style={s.date}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </View>
              <Text style={s.table}>{formatTable(item.table_name)}</Text>
              <Text style={s.summary}>{summarize(item)}</Text>
            </Glass>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badge: {
    color: Brand.sage,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  date: {
    color: a(Brand.sage, 0.65),
    fontSize: 11,
  },
  table: {
    color: "#EAF3EC",
    fontSize: 16,
    fontWeight: "700",
  },
  summary: {
    color: a(Brand.sage, 0.85),
    fontSize: 13,
  },
  empty: {
    color: a(Brand.sage, 0.75),
    textAlign: "center",
    marginTop: 40,
  },
  error: {
    color: "#D9B8EA",
    marginHorizontal: 16,
    marginBottom: 8,
  },
});
