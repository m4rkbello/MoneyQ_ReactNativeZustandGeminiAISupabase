import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

import { Background, Chip, Glass, ScreenHeader } from "@/components/ui";
import { Brand } from "@/constants/brand";
import { contentWidth } from "@/constants/layout";
import { supabase } from "@/lib/supabase";

// ...keep AuditLog type, ACTION_LABEL, formatTable, summarize as they are...

type ActionFilter = "" | AuditLog["action"];

export default function History() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [action, setAction] = useState<ActionFilter>("");

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError("");

      let q = supabase
        .from("audit_logs")
        .select("id, table_name, action, old_data, new_data, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (action) q = q.eq("action", action);
      const { data, error } = await q;

      if (error) setError(error.message);
      else setLogs((data as AuditLog[]) ?? []);

      setLoading(false);
      setRefreshing(false);
    },
    [action],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <ScreenHeader title="History" subtitle="Recent activity log" back />

      <View
        style={[{ paddingHorizontal: 16, paddingVertical: 8 }, contentWidth]}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Chip label="All" active={!action} onPress={() => setAction("")} />
          {(["INSERT", "UPDATE", "DELETE"] as const).map((k) => (
            <Chip
              key={k}
              label={ACTION_LABEL[k]}
              active={action === k}
              onPress={() => setAction(k)}
            />
          ))}
        </ScrollView>
      </View>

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
