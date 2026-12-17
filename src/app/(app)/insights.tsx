import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { supabase } from "../../lib/supabase";
import { colors, useResponsive } from "../../lib/theme";
import { firstName } from "../../lib/user";
import { useAuth } from "../../stores/auth";

type Insight = {
  id: string;
  kind: string;
  title: string;
  summary: string;
  model: string | null;
  created_at: string;
};

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  spending: "card-outline",
  budget: "pie-chart-outline",
  saving: "wallet-outline",
  debt: "trending-down-outline",
  tip: "bulb-outline",
};

export default function Insights() {
  const { s, contentMax } = useResponsive();
  const insets = useSafeAreaInsets();
  const user = useAuth((st) => st.session?.user);
  const [rows, setRows] = useState<Insight[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("ai_insights")
      .select("id, kind, title, summary, model, created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) setError(error.message);
    else setRows(data ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const generate = async () => {
    setBusy(true);
    setError("");
    const { error } = await supabase.functions.invoke("generate-insights", {
      body: {},
    });
    if (error) {
      // The real reason is inside the response body, not in error.message
      const body = await (error as any).context?.json?.().catch(() => null);
      setError(body?.error ?? body?.message ?? error.message);
    } else await load();
    setBusy(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{
        width: "100%",
        maxWidth: contentMax,
        alignSelf: "center",
        padding: s(14),
        paddingLeft: s(14) + insets.left,
        paddingRight: s(14) + insets.right,
        paddingBottom: s(24) + insets.bottom,
        gap: 12,
      }}
      refreshControl={
        <RefreshControl
          refreshing={false}
          onRefresh={load}
          tintColor={colors.text}
        />
      }
    >
      <View
        style={{
          backgroundColor: colors.card,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: colors.border,
          padding: s(18),
          gap: 10,
        }}
      >
        <Text
          style={{ color: colors.text, fontSize: s(22), fontWeight: "800" }}
        >
          Hi {firstName(user)} 👋
        </Text>
        <Text style={{ color: colors.sub, fontSize: s(14), lineHeight: s(20) }}>
          MoneyQ AI reviews your spending, budgets, goals and debts.
        </Text>
        <Pressable
          onPress={generate}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => ({
            minHeight: 48,
            borderRadius: 14,
            backgroundColor: colors.ok,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            opacity: busy || pressed ? 0.7 : 1,
          })}
        >
          {busy ? (
            <ActivityIndicator color={colors.bg} />
          ) : (
            <Ionicons name="sparkles" size={s(18)} color={colors.bg} />
          )}
          <Text
            style={{ color: colors.bg, fontSize: s(15), fontWeight: "700" }}
          >
            {busy ? "Analyzing…" : "Generate insights"}
          </Text>
        </Pressable>
        {!!error && (
          <Text selectable style={{ color: colors.danger, fontSize: s(13) }}>
            {error}
          </Text>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.ok} style={{ marginTop: 30 }} />
      ) : rows.length === 0 ? (
        <Text style={{ color: colors.sub, textAlign: "center", marginTop: 30 }}>
          No insights yet. Tap Generate insights.
        </Text>
      ) : (
        // flexBasis wraps cards by the real space available: 1, 2 or 3 columns
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {rows.map((r) => (
            <View
              key={r.id}
              style={{
                flexGrow: 1,
                flexBasis: 280,
                minWidth: 0,
                backgroundColor: colors.card,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.border,
                padding: s(16),
                gap: 8,
              }}
            >
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
              >
                <Ionicons
                  name={ICONS[r.kind] ?? "bulb-outline"}
                  size={s(20)}
                  color={colors.ok}
                />
                <Text
                  style={{
                    flex: 1,
                    color: colors.text,
                    fontSize: s(16),
                    fontWeight: "700",
                  }}
                >
                  {r.title}
                </Text>
              </View>
              <Text
                style={{
                  color: colors.text,
                  fontSize: s(14),
                  lineHeight: s(21),
                }}
              >
                {r.summary}
              </Text>
              <Text style={{ color: colors.sub, fontSize: s(11) }}>
                {new Date(r.created_at).toLocaleDateString()}
                {r.model ? ` · ${r.model}` : ""}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
