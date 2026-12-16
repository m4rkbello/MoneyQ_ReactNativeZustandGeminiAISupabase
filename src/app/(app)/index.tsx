import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { Card, Progress } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { colors, useResponsive } from "../../lib/theme";
import { computeBalances, money, monthStart } from "../../lib/util";

export default function Home() {
  const { s, cols, contentMax } = useResponsive();
  const [d, setD] = useState<any>({
    accounts: [],
    txs: [],
    budgets: [],
    cats: [],
  });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [a, t, b, c] = await Promise.all([
      supabase.from("accounts").select("*"),
      supabase
        .from("transactions")
        .select("*")
        .order("occurred_on", { ascending: false })
        .limit(3000),
      supabase.from("budgets").select("*"),
      supabase.from("categories").select("*"),
    ]);
    setD({
      accounts: a.data ?? [],
      txs: t.data ?? [],
      budgets: b.data ?? [],
      cats: c.data ?? [],
    });
    setRefreshing(false);
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const bal = computeBalances(d.accounts, d.txs);
  const total = Object.values(bal).reduce((x: number, y: any) => x + y, 0);
  const m = d.txs.filter((t: any) => t.occurred_on >= monthStart());
  const income = m
    .filter((t: any) => t.type === "income")
    .reduce((x: number, t: any) => x + Number(t.amount), 0);
  const expense = m
    .filter((t: any) => t.type === "expense")
    .reduce((x: number, t: any) => x + Number(t.amount), 0);
  const catName = Object.fromEntries(d.cats.map((c: any) => [c.id, c.name]));
  const acctName = Object.fromEntries(
    d.accounts.map((c: any) => [c.id, c.name]),
  );
  const spentBy: Record<string, number> = {};
  m.filter((t: any) => t.type === "expense" && t.category_id).forEach(
    (t: any) => {
      spentBy[t.category_id] = (spentBy[t.category_id] ?? 0) + Number(t.amount);
    },
  );

  const stat = (label: string, value: number, color = colors.text) => (
    <Card style={{ flex: 1, minWidth: cols === 1 ? "46%" : 0 }}>
      <Text style={{ color: colors.sub, fontSize: s(12) }}>{label}</Text>
      <Text
        style={{ color, fontSize: s(20), fontWeight: "800", marginTop: 4 }}
        adjustsFontSizeToFit
        numberOfLines={1}
      >
        {money(value)}
      </Text>
    </Card>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: s(14), paddingBottom: 40 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.text}
          onRefresh={() => {
            setRefreshing(true);
            load();
          }}
        />
      }
    >
      <View
        style={{
          width: "100%",
          maxWidth: contentMax,
          alignSelf: "center",
          gap: 12,
        }}
      >
        <Card
          style={{
            backgroundColor: colors.primary,
            borderColor: colors.primary,
          }}
        >
          <Text style={{ color: "#ede9fe", fontSize: s(13) }}>
            Total balance
          </Text>
          <Text
            style={{
              color: "#fff",
              fontSize: s(30),
              fontWeight: "800",
              marginTop: 4,
            }}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {money(total)}
          </Text>
          <Text style={{ color: "#ede9fe", fontSize: s(12), marginTop: 4 }}>
            {d.accounts.length} account{d.accounts.length === 1 ? "" : "s"}
          </Text>
        </Card>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {stat("Income this month", income, colors.ok)}
          {stat("Spent this month", expense, colors.danger)}
          {stat(
            "Net",
            income - expense,
            income - expense >= 0 ? colors.ok : colors.danger,
          )}
        </View>

        {d.budgets.length > 0 && (
          <Card>
            <Text
              style={{
                color: colors.text,
                fontSize: s(15),
                fontWeight: "700",
                marginBottom: 4,
              }}
            >
              Budgets
            </Text>
            {d.budgets.slice(0, 5).map((b: any) => {
              const spent = spentBy[b.category_id] ?? 0;
              return (
                <View key={b.id} style={{ marginTop: 10 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                    }}
                  >
                    <Text style={{ color: colors.text, fontSize: s(13) }}>
                      {catName[b.category_id] ?? "Category"}
                    </Text>
                    <Text style={{ color: colors.sub, fontSize: s(12) }}>
                      {money(spent)} / {money(Number(b.monthly_limit))}
                    </Text>
                  </View>
                  <Progress value={spent} max={Number(b.monthly_limit)} />
                </View>
              );
            })}
          </Card>
        )}

        <Card>
          <Text
            style={{
              color: colors.text,
              fontSize: s(15),
              fontWeight: "700",
              marginBottom: 4,
            }}
          >
            Recent transactions
          </Text>
          {d.txs.length === 0 && (
            <Text style={{ color: colors.sub, marginTop: 8 }}>
              No transactions yet. Add one from Transactions.
            </Text>
          )}
          {d.txs.slice(0, 6).map((t: any) => (
            <View
              key={t.id}
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                paddingVertical: 8,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                marginTop: 6,
              }}
            >
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text
                  style={{ color: colors.text, fontSize: s(14) }}
                  numberOfLines={1}
                >
                  {t.note || catName[t.category_id] || t.type}
                </Text>
                <Text style={{ color: colors.sub, fontSize: s(11.5) }}>
                  {t.occurred_on} · {acctName[t.account_id]}
                </Text>
              </View>
              <Text
                style={{
                  color:
                    t.type === "income"
                      ? colors.ok
                      : t.type === "expense"
                        ? colors.danger
                        : colors.text,
                  fontWeight: "700",
                  fontSize: s(14),
                }}
              >
                {t.type === "expense" ? "-" : t.type === "income" ? "+" : ""}
                {money(Number(t.amount))}
              </Text>
            </View>
          ))}
        </Card>
      </View>
    </ScrollView>
  );
}
