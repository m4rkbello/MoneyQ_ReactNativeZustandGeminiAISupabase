import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";

import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { supabase } from "@/lib/supabase";

import { useAccounts, useTransactions } from "@/stores";
import { formatMoney, todayLocal } from "@/utils/format";

type Row = Record<string, any>;

function Card({ children }: { children: ReactNode }) {
  const c = useBrand();
  return (
    <View
      style={{
        backgroundColor: c.card,
        borderColor: c.border,
        borderWidth: 1,
        borderRadius: 16,
        padding: 16,
        gap: 10,
      }}
    >
      {children}
    </View>
  );
}

function Title({ children }: { children: string }) {
  const c = useBrand();
  return (
    <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>
      {children}
    </Text>
  );
}

function Bar({ pct, color }: { pct: number; color: string }) {
  const c = useBrand();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: c.background }}>
      <View
        style={{
          height: 8,
          borderRadius: 4,
          width: `${Math.min(Math.max(pct, 0), 1) * 100}%`,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

function Line({
  left,
  right,
  rightColor,
}: {
  left: string;
  right: string;
  rightColor?: string;
}) {
  const c = useBrand();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      <Text style={{ color: c.text }}>{left}</Text>
      <Text style={{ color: rightColor ?? c.text, fontWeight: "600" }}>
        {right}
      </Text>
    </View>
  );
}

const num = (rows: Row[] | null, keys: string[]) =>
  (rows ?? []).map((r) => {
    const o = { ...r };
    for (const k of keys) o[k] = Number(r[k]);
    return o;
  });

export default function Dashboard() {
  const c = useBrand();
  const tx = useTransactions((s) => s.items);
  const accountItems = useAccounts((s) => s.items);

  const [balances, setBalances] = useState<Row[]>([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [budgets, setBudgets] = useState<Row[]>([]);
  const [spend, setSpend] = useState<Row[]>([]);
  const [goals, setGoals] = useState<Row[]>([]);
  const [debts, setDebts] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const month = todayLocal().slice(0, 7) + "-01";
    const [b, s, bu, sp, g, d] = await Promise.all([
      supabase
        .from("v_account_balances")
        .select("id, name, balance")
        .order("name"),
      supabase
        .from("v_monthly_summary")
        .select("income, expense")
        .eq("month", month)
        .maybeSingle(),
      supabase
        .from("v_budget_status")
        .select("id, category, monthly_limit, spent"),
      supabase
        .from("v_category_spend")
        .select("category, spent")
        .eq("month", month)
        .order("spent", { ascending: false })
        .limit(5),
      supabase.from("v_goal_progress").select("id, name, target, saved"),
      supabase
        .from("v_debt_status")
        .select("id, person, direction, remaining")
        .gt("remaining", 0),
    ]);
    const err =
      b.error || s.error || bu.error || sp.error || g.error || d.error;
    setError(err ? err.message : "");
    setBalances(num(b.data, ["balance"]));
    setSummary({
      income: Number(s.data?.income ?? 0),
      expense: Number(s.data?.expense ?? 0),
    });
    setBudgets(num(bu.data, ["monthly_limit", "spent"]));
    setSpend(num(sp.data, ["spent"]));
    setGoals(num(g.data, ["target", "saved"]));
    setDebts(num(d.data, ["remaining"]));
  }, []);

  useEffect(() => {
    void useTransactions.getState().fetch("silent");
    void useAccounts.getState().fetch("silent");
  }, []);

  // views don't push realtime events, so reload when the underlying data changes
  useEffect(() => {
    void load();
  }, [tx, accountItems, load]);
  // goals/debts have no realtime, so also reload when the screen regains focus
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      useTransactions.getState().fetch("silent"),
      useAccounts.getState().fetch("silent"),
      load(),
    ]);
    setRefreshing(false);
  };

  const total = balances.reduce((a, b) => a + b.balance, 0);
  const net = summary.income - summary.expense;
  const maxSpend = Math.max(1, ...spend.map((r) => r.spent));

  return (
    <ScrollView
      contentContainerStyle={[{ padding: 16, gap: 14 }, contentWidth]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={c.focus}
        />
      }
    >
      {!!error && <Text style={{ color: c.error }}>{error}</Text>}

      <View
        style={{ backgroundColor: c.button, borderRadius: 18, padding: 20 }}
      >
        <Text style={{ color: c.buttonText, opacity: 0.8 }}>Total balance</Text>
        <Text style={{ color: c.buttonText, fontSize: 32, fontWeight: "800" }}>
          {formatMoney(total)}
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Card>
            <Text style={{ color: c.placeholder }}>Income</Text>
            <Text style={{ color: c.link, fontSize: 18, fontWeight: "700" }}>
              {formatMoney(summary.income)}
            </Text>
          </Card>
        </View>
        <View style={{ flex: 1 }}>
          <Card>
            <Text style={{ color: c.placeholder }}>Expenses</Text>
            <Text style={{ color: c.error, fontSize: 18, fontWeight: "700" }}>
              {formatMoney(summary.expense)}
            </Text>
          </Card>
        </View>
      </View>

      <Card>
        <Text style={{ color: c.placeholder }}>Net this month</Text>
        <Text
          style={{
            color: net >= 0 ? c.link : c.error,
            fontSize: 18,
            fontWeight: "700",
          }}
        >
          {net >= 0 ? "+" : "−"}
          {formatMoney(Math.abs(net))}
        </Text>
      </Card>

      <Card>
        <Title>Accounts</Title>
        {!balances.length && (
          <Text style={{ color: c.placeholder }}>
            No accounts yet. Add one in the Accounts tab.
          </Text>
        )}
        {balances.map((a) => (
          <Line key={a.id} left={a.name} right={formatMoney(a.balance)} />
        ))}
      </Card>

      {!!spend.length && (
        <Card>
          <Title>Top spending this month</Title>
          {spend.map((r, i) => (
            <View key={i} style={{ gap: 4 }}>
              <Line
                left={r.category ?? "Uncategorized"}
                right={formatMoney(r.spent)}
              />
              <Bar pct={r.spent / maxSpend} color={c.focus} />
            </View>
          ))}
        </Card>
      )}

      {!!budgets.length && (
        <Card>
          <Title>Budgets</Title>
          {budgets.map((b) => {
            const over = b.spent > b.monthly_limit;
            return (
              <View key={b.id} style={{ gap: 4 }}>
                <Line
                  left={b.category}
                  right={`${formatMoney(b.spent)} / ${formatMoney(b.monthly_limit)}`}
                  rightColor={over ? c.error : c.placeholder}
                />
                <Bar
                  pct={b.spent / b.monthly_limit}
                  color={over ? c.error : c.focus}
                />
              </View>
            );
          })}
        </Card>
      )}

      {!!goals.length && (
        <Card>
          <Title>Goals</Title>
          {goals.map((g) => (
            <View key={g.id} style={{ gap: 4 }}>
              <Line
                left={g.name}
                right={`${formatMoney(g.saved)} / ${formatMoney(g.target)}`}
                rightColor={c.placeholder}
              />
              <Bar pct={g.saved / g.target} color={c.link} />
            </View>
          ))}
        </Card>
      )}

      {!!debts.length && (
        <Card>
          <Title>Debts</Title>
          {debts.map((d) => (
            <Line
              key={d.id}
              left={`${d.direction === "i_owe" ? "I owe" : "Owes me"} · ${d.person}`}
              right={formatMoney(d.remaining)}
              rightColor={d.direction === "i_owe" ? c.error : c.link}
            />
          ))}
        </Card>
      )}

      <Card>
        <Title>Recent transactions</Title>
        {!tx.length && (
          <Text style={{ color: c.placeholder }}>No transactions yet.</Text>
        )}
        {tx.slice(0, 8).map((t) => (
          <View
            key={t.id}
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text }} numberOfLines={1}>
                {t.note || t.type}
              </Text>
              <Text style={{ color: c.placeholder, fontSize: 12 }}>
                {t.occurred_on}
              </Text>
            </View>
            <Text
              style={{
                fontWeight: "700",
                color:
                  t.type === "expense"
                    ? c.error
                    : t.type === "income"
                      ? c.link
                      : c.text,
              }}
            >
              {t.type === "expense" ? "−" : t.type === "income" ? "+" : ""}
              {formatMoney(t.amount)}
            </Text>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}
