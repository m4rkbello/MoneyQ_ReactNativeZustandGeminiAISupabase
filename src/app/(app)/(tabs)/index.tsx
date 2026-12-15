// app/(tabs)/index.tsx  (or wherever your home screen is)
import {
  getPeriodSummary,
  getSpendingProfile,
  monthRange,
  peso,
  type PeriodSummary,
} from "@/lib/summary";
import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const empty: PeriodSummary = {
  income: 0,
  expense: 0,
  net: 0,
  count: 0,
  savingsRate: 0,
};

function Card({
  label,
  value,
  color,
  href,
}: {
  label: string;
  value: string;
  color?: string;
  href: Href;
}) {
  const router = useRouter();
  return (
    <Pressable
      style={({ pressed }) => [s.card, pressed && { opacity: 0.6 }]}
      onPress={() => router.push(href)}
    >
      <Text style={s.cardLabel}>{label}</Text>
      <Text style={[s.cardValue, color ? { color } : null]}>{value}</Text>
    </Pressable>
  );
}

export default function Dashboard() {
  const [sum, setSum] = useState<PeriodSummary>(empty);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { from, to } = monthRange();
      setSum(await getPeriodSummary(from, to));
    } catch (e: any) {
      setError(e.message ?? "Failed to load summary");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const profile = getSpendingProfile(sum);

  return (
    <ScrollView
      style={s.wrap}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={load}
          tintColor="#fff"
        />
      }
    >
      {!!error && <Text style={s.error}>{error}</Text>}

      <Text style={s.h}>This month</Text>
      <View style={s.grid}>
        <Card
          label="Credit (Income)"
          value={peso(sum.income)}
          color="#22c55e"
          href="/transactions?type=income"
        />
        <Card
          label="Debit (Expenses)"
          value={peso(sum.expense)}
          color="#ef4444"
          href="/transactions?type=expense"
        />
        <Card label="Net" value={peso(sum.net)} href="/transactions" />
        <Card
          label="Transactions"
          value={String(sum.count)}
          href="/transactions"
        />
      </View>

      <Text style={s.h}>Manage</Text>
      <View style={s.grid}>
        <Card label="Accounts" value="View →" href="/accounts" />
        <Card label="Budgets" value="View →" href="/budgets" />
        <Card label="Goals" value="View →" href="/goals" />
      </View>

      <Text style={s.h}>AI Insight</Text>
      <View style={[s.insight, { borderColor: profile.color }]}>
        <Text style={s.emoji}>{profile.emoji}</Text>
        <Text style={[s.label, { color: profile.color }]}>{profile.label}</Text>
        <Text style={s.msg}>{profile.message}</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#0f172a" },
  h: { color: "#fff", fontSize: 18, fontWeight: "700", marginVertical: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  card: {
    width: "48%",
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 16,
  },
  cardLabel: { color: "#94a3b8", fontSize: 13 },
  cardValue: { color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 6 },
  insight: {
    backgroundColor: "#1e293b",
    borderRadius: 14,
    borderWidth: 2,
    padding: 18,
    alignItems: "center",
  },
  emoji: { fontSize: 40 },
  label: { fontSize: 20, fontWeight: "800", marginTop: 6 },
  msg: { color: "#cbd5e1", textAlign: "center", marginTop: 8, lineHeight: 20 },
  error: { color: "#f87171", marginBottom: 8 },
});
