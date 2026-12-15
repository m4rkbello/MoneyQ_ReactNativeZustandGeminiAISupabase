import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";

import { Chip, Glass, ScreenHeader } from "@/components/glass";
import { a, Brand } from "@/constants/brand";
import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { useFirstName } from "@/hooks/use-first-name";
import { PERIODS, rangeOf, type Period } from "@/lib/period";
import { supabase } from "@/lib/supabase";
import { useAccounts, useTransactions } from "@/stores";
import { formatMoney } from "@/utils/format";

type Row = Record<string, any>;
const num = (rows: Row[] | null, keys: string[]) =>
  (rows ?? []).map((r) => {
    const o = { ...r };
    for (const k of keys) o[k] = Number(r[k]);
    return o;
  });

const Card = ({ children }: { children: ReactNode }) => (
  <Glass>{children}</Glass>
);

function Title({ children }: { children: string }) {
  const c = useBrand();
  return (
    <Text style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>
      {children}
    </Text>
  );
}
function Bar({ pct, color }: { pct: number; color: string }) {
  return (
    <View
      style={{
        height: 8,
        borderRadius: 4,
        backgroundColor: a(Brand.sage, 0.15),
      }}
    >
      <View
        style={{
          height: 8,
          borderRadius: 4,
          width: `${Math.min(Math.max(pct || 0, 0), 1) * 100}%`,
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
    <View
      style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}
    >
      <Text style={{ color: c.text, flexShrink: 1 }} numberOfLines={1}>
        {left}
      </Text>
      <Text style={{ color: rightColor ?? c.text, fontWeight: "600" }}>
        {right}
      </Text>
    </View>
  );
}

export default function Dashboard() {
  const c = useBrand();
  const name = useFirstName();
  const tx = useTransactions((s) => s.items);
  const accountItems = useAccounts((s) => s.items);

  const [period, setPeriod] = useState<Period>("month");
  const [balances, setBalances] = useState<Row[]>([]);
  const [summary, setSummary] = useState({ income: 0, expense: 0 });
  const [spend, setSpend] = useState<Row[]>([]);
  const [budgets, setBudgets] = useState<Row[]>([]);
  const [goals, setGoals] = useState<Row[]>([]);
  const [debts, setDebts] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const r = rangeOf(period);
    const args = { p_from: r.from || null, p_to: r.to || null };
    const [b, s, sp, bu, g, d] = await Promise.all([
      supabase
        .from("v_account_balances")
        .select("id, name, balance")
        .order("name"),
      supabase.rpc("period_summary", args).maybeSingle(),
      supabase.rpc("period_category_spend", args),
      supabase
        .from("v_budget_status")
        .select("id, category, monthly_limit, spent"),
      supabase
        .from("v_goal_progress")
        .select("id, name, target, saved, due_on"),
      supabase
        .from("v_debt_status")
        .select("id, person, direction, remaining")
        .gt("remaining", 0),
    ]);
    const err =
      b.error || s.error || sp.error || bu.error || g.error || d.error;
    setError(err ? err.message : "");
    setBalances(num(b.data, ["balance"]));
    const sd = s.data as Row | null;
    setSummary({
      income: Number(sd?.income ?? 0),
      expense: Number(sd?.expense ?? 0),
    });
    setSpend(num(sp.data as Row[] | null, ["spent"]));
    setBudgets(num(bu.data, ["monthly_limit", "spent"]));
    setGoals(num(g.data, ["target", "saved"]));
    setDebts(num(d.data, ["remaining"]));
  }, [period]);

  useEffect(() => {
    void useTransactions.getState().fetch("silent");
    void useAccounts.getState().fetch("silent");
  }, []);
  useEffect(() => {
    void load();
  }, [tx, accountItems, load]);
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

  const total = balances.reduce((s, x) => s + x.balance, 0);
  const net = summary.income - summary.expense;
  const maxSpend = Math.max(1, ...spend.map((r) => r.spent));
  const label = PERIODS.find((p) => p.key === period)!.label.toLowerCase();

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="MoneyQ" subtitle={`Hello, ${name}`} />
      <ScrollView
        contentContainerStyle={[
          { padding: 16, paddingBottom: 130, gap: 14 },
          contentWidth,
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={c.focus}
          />
        }
      >
        {!!error && <Text style={{ color: c.error }}>{error}</Text>}

        <Card>
          <Text style={{ color: c.placeholder }}>Total balance</Text>
          <Text style={{ color: c.text, fontSize: 32, fontWeight: "800" }}>
            {formatMoney(total)}
          </Text>
        </Card>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {PERIODS.map((p) => (
            <Chip
              key={p.key}
              label={p.key === "day" ? "Today" : p.label}
              active={period === p.key}
              onPress={() => setPeriod(p.key)}
            />
          ))}
        </ScrollView>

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
              <Text style={{ color: c.placeholder }}>Spent</Text>
              <Text style={{ color: c.error, fontSize: 18, fontWeight: "700" }}>
                {formatMoney(summary.expense)}
              </Text>
            </Card>
          </View>
        </View>

        <Card>
          <Text style={{ color: c.placeholder }}>Net ({label})</Text>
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
          {balances.map((x) => (
            <Line key={x.id} left={x.name} right={formatMoney(x.balance)} />
          ))}
        </Card>

        {!!spend.length && (
          <Card>
            <Title>{`Top spending (${label})`}</Title>
            {spend.map((r, i) => (
              <View key={i} style={{ gap: 4 }}>
                <Line left={r.category} right={formatMoney(r.spent)} />
                <Bar pct={r.spent / maxSpend} color={c.focus} />
              </View>
            ))}
          </Card>
        )}

        {!!budgets.length && (
          <Card>
            <Title>Budgets (this month)</Title>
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
            {goals.map((g) => {
              const pct = g.target ? g.saved / g.target : 0;
              return (
                <View key={g.id} style={{ gap: 4 }}>
                  <Line
                    left={`${g.name}${pct >= 1 ? " ✓" : ""}`}
                    right={`${Math.round(pct * 100)}% · ${formatMoney(g.saved)} / ${formatMoney(g.target)}`}
                    rightColor={c.placeholder}
                  />
                  <Bar pct={pct} color={c.link} />
                </View>
              );
            })}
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
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                gap: 8,
              }}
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
    </View>
  );
}
