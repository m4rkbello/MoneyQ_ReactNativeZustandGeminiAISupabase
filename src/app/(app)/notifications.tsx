import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";

import { Background, Glass } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { supabase } from "@/lib/supabase";
import { useResponsive } from "@/lib/theme";

type N = { id: string; kind: string; title: string; body: string | null; read_at: string | null; created_at: string };
const ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  budget_alert: "pie-chart-outline", goal: "flag-outline", debt_due: "people-outline",
  bill_due: "receipt-outline", insight: "sparkles-outline", security: "shield-outline", system: "information-circle-outline",
};

export default function Notifications() {
  const { s, contentMax } = useResponsive();
  const [rows, setRows] = useState<N[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(100);
    setRows((data as N[]) ?? []);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const markAll = async () => {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    load();
  };
  const markOne = async (id: string) => {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    load();
  };

  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.id}
        refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={Brand.sage} />}
        contentContainerStyle={{ padding: s(14), gap: 10, width: "100%", maxWidth: contentMax ?? 640, alignSelf: "center" }}
        ListHeaderComponent={
          rows.some((r) => !r.read_at) ? (
            <Pressable onPress={markAll} style={{ alignSelf: "flex-end", paddingVertical: 6 }}>
              <Text style={{ color: Brand.sage, fontWeight: "700" }}>Mark all read</Text>
            </Pressable>
          ) : null
        }
        ListEmptyComponent={<Text style={{ color: a(Brand.sage, 0.8), textAlign: "center", marginTop: 40 }}>You're all caught up.</Text>}
        renderItem={({ item: r }) => (
          <Glass onPress={() => !r.read_at && markOne(r.id)} contentStyle={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
            <Ionicons name={ICON[r.kind] ?? "notifications-outline"} size={22} color={Brand.sage} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ color: "#EAF3EC", fontWeight: r.read_at ? "500" : "800", fontSize: s(15) }}>{r.title}</Text>
              {!!r.body && <Text style={{ color: a(Brand.sage, 0.9), fontSize: s(13) }}>{r.body}</Text>}
              <Text style={{ color: a(Brand.sage, 0.6), fontSize: s(11) }}>{new Date(r.created_at).toLocaleString()}</Text>
            </View>
            {!r.read_at && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: Brand.sage, marginTop: 6 }} />}
          </Glass>
        )}
      />
    </View>
  );
}
