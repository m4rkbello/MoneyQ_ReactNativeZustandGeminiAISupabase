import { useFocusEffect, useRouter, type Href } from "expo-router";
import { useCallback, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Background, Glass, ScreenHeader } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { contentWidth } from "@/constants/layout";
import {
  getPeriodSummary,
  getSpendingProfile,
  monthRange,
  peso,
  type PeriodSummary,
} from "@/lib/summary";

const empty: PeriodSummary = {
  income: 0,
  expense: 0,
  net: 0,
  count: 0,
  savingsRate: 0,
};
const TEXT = "#EAF3EC";
const DIM = a(Brand.sage, 0.85);

function Stat({
  label,
  value,
  href,
  color,
}: {
  label: string;
  value: string;
  href: Href;
  color?: string;
}) {
  const router = useRouter();
  return (
    <View style={{ width: "48%" }}>
      <Glass onPress={() => router.push(href)} contentStyle={{ gap: 4 }}>
        <Text style={s.label}>{label}</Text>
        <Text
          style={[s.value, color ? { color } : null]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>
      </Glass>
    </View>
  );
}

function LinkCard({ label, href }: { label: string; href: Href }) {
  const router = useRouter();
  return (
    <View style={{ width: "31%" }}>
      <Glass
        onPress={() => router.push(href)}
        contentStyle={{ alignItems: "center", padding: 14 }}
      >
        <Text style={s.linkText}>{label}</Text>
        <Text style={s.arrow}>→</Text>
      </Glass>
    </View>
  );
}

export default function Home() {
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
    <View style={{ flex: 1 }}>
      <Background />
      <ScreenHeader title="Home" subtitle="This month" />
      <ScrollView
        contentContainerStyle={[
          { padding: 16, paddingBottom: 40, gap: 12 },
          contentWidth,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={load}
            tintColor={Brand.sage}
          />
        }
      >
        {!!error && <Text style={s.error}>{error}</Text>}

        <Glass tint={Brand.sage}>
          <Text style={s.label}>Net this month</Text>
          <Text style={s.hero}>{peso(sum.net)}</Text>
          <Text style={s.label}>
            {sum.count} transactions · saving{" "}
            {(sum.savingsRate * 100).toFixed(0)}%
          </Text>
        </Glass>

        <View style={s.grid}>
          <Stat
            label="Credit (Income)"
            value={peso(sum.income)}
            color={Brand.sage}
            href="/transactions?type=income"
          />
          <Stat
            label="Debit (Expenses)"
            value={peso(sum.expense)}
            color="#D9B8EA"
            href="/transactions?type=expense"
          />
        </View>

        <Text style={s.h}>Manage</Text>
        <View style={s.grid}>
          <LinkCard label="Accounts" href="/accounts" />
          <LinkCard label="Budgets" href="/crud/budgets" />
          <LinkCard label="Goals" href="/crud/goals" />
        </View>

        <Text style={s.h}>AI Insight</Text>
        <Glass tint={Brand.aubergine} contentStyle={{ alignItems: "center" }}>
          <Text style={{ fontSize: 40 }}>{profile.emoji}</Text>
          <Text style={[s.insight, { color: profile.color }]}>
            {profile.label}
          </Text>
          <Text style={s.msg}>{profile.message}</Text>
        </Glass>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  label: { color: DIM, fontSize: 13 },
  value: { color: TEXT, fontSize: 20, fontWeight: "700" },
  hero: { color: TEXT, fontSize: 38, fontWeight: "800" },
  h: { color: TEXT, fontSize: 18, fontWeight: "700", marginTop: 8 },
  grid: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
  linkText: { color: TEXT, fontWeight: "600", fontSize: 14 },
  arrow: { color: Brand.sage, fontSize: 18 },
  insight: { fontSize: 20, fontWeight: "800" },
  msg: { color: TEXT, textAlign: "center", lineHeight: 20, opacity: 0.85 },
  error: { color: "#D9B8EA" },
});
