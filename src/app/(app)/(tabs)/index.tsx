import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Bar, Chip, Glass, Line, Muted, Page, Title } from "@/components/glass";
import { Brand, a } from "@/constants/brand";
import { supabase } from "@/lib/supabase";
import { useAccounts, useTransactions } from "@/stores";
import { useAuth } from "@/stores/auth";
import { formatMoney } from "@/utils/format";
import { PERIODS, rangeOf, type Period } from "@/utils/period";
import { firstName } from "@/utils/user";

type Row = Record<string, any>;
const n = (v: unknown) => Number(v ?? 0);

export default function Dashboard() {
  const user = useAuth((s) => s.session?.user);
  const tx = useTransactions((s) => s.items);
  const accountItems = useAccounts((s) => s.items);

  const [period, setPeriod] = useState<Period>("month");
  const [offset, setOffset] = useState(0);
  const [report, setReport] = useState<Row>({});
  const [balances, setBalances] = useState<Row[]>([]);
  const [budgets, setBudgets] = useState<Row[]>([]);
  const [debts, setDebts] = useState<Row[]>([]);
  const [error, setError] = useState("");
  const range = rangeOf(period, offset);

  const load = useCallback(async () => {
    const [r, b, bu, d] = await Promise.all([
      supabase.rpc("period_report", { p_from: range.from, p_to: range.to }),
      supabase
        .from("v_account_balances")
        .select("id, name, balance")
        .order("name"),
      supabase
        .from("v_budget_status")
        .select("id, category, monthly_limit, spent"),
      supabase
        .from("v_debt_status")
        .select("id, person, direction, remaining")
        .gt("remaining", 0),
    ]);
    const err = r.error || b.error || bu.error || d.error;
    setError(err?.message ?? "");
    setReport((r.data as Row) ?? {});
    setBalances(b.data ?? []);
    setBudgets(bu.data ?? []);
    setDebts(d.data ?? []);
  }, [range.from, range.to]);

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

  const income = n(report.income);
  const expense = n(report.expense);
  const net = income - expense;
  const total = balances.reduce((s, b) => s + n(b.balance), 0);
  const cats: Row[] = (report.by_category ?? []).slice(0, 6);
  const maxCat = Math.max(1, ...cats.map((c) => n(c.spent)));

  // daily bars (monthly bars for year / all)
  const grouped = new Map<string, number>();
  for (const r of (report.by_day ?? []) as Row[]) {
    const k =
      period === "year" || period === "all"
        ? String(r.day).slice(0, 7)
        : String(r.day);
    grouped.set(k, (grouped.get(k) ?? 0) + n(r.expense));
  }
  const bars = [...grouped.entries()].slice(-24);
  const maxBar = Math.max(1, ...bars.map(([, v]) => v));

  const go = (type?: string) =>
    router.push({
      pathname: "/transactions",
      params: { ...(type ? { type } : {}), from: range.from, to: range.to },
    });

  return (
    <Page
      title={`Hi, ${firstName(user)}`}
      subtitle="Here is your money at a glance"
      onRefresh={async () => {
        await Promise.all([
          useTransactions.getState().fetch("silent"),
          useAccounts.getState().fetch("silent"),
          load(),
        ]);
      }}
    >
      {!!error && <Text style={{ color: "#FF8A80" }}>{error}</Text>}

      <Glass>
        <Muted>Total balance</Muted>
        <Text style={{ color: Brand.sage, fontSize: 32, fontWeight: "800" }}>
          {formatMoney(total)}
        </Text>
      </Glass>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {PERIODS.map((p) => (
          <Chip
            key={p.key}
            label={p.label}
            active={p.key === period}
            onPress={() => {
              setPeriod(p.key);
              setOffset(0);
            }}
          />
        ))}
      </View>

      {period !== "all" && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Pressable onPress={() => setOffset(offset - 1)} hitSlop={12}>
            <Ionicons name="chevron-back" size={22} color={Brand.sage} />
          </Pressable>
          <Text style={{ color: Brand.sage, fontWeight: "700" }}>
            {range.label}
          </Text>
          <Pressable
            onPress={() => setOffset(Math.min(0, offset + 1))}
            disabled={offset >= 0}
            hitSlop={12}
            style={{ opacity: offset >= 0 ? 0.3 : 1 }}
          >
            <Ionicons name="chevron-forward" size={22} color={Brand.sage} />
          </Pressable>
        </View>
      )}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Glass
          style={{ flexGrow: 1, flexBasis: 150 }}
          onPress={() => go("income")}
        >
          <Muted>Income</Muted>
          <Text style={{ color: Brand.sage, fontSize: 18, fontWeight: "700" }}>
            +{formatMoney(income)}
          </Text>
        </Glass>
        <Glass
          style={{ flexGrow: 1, flexBasis: 150 }}
          onPress={() => go("expense")}
        >
          <Muted>Expenses (tap to list)</Muted>
          <Text style={{ color: Brand.sage, fontSize: 18, fontWeight: "700" }}>
            −{formatMoney(expense)}
          </Text>
        </Glass>
        <Glass style={{ flexGrow: 1, flexBasis: 150 }} onPress={() => go()}>
          <Muted>Net</Muted>
          <Text style={{ color: Brand.sage, fontSize: 18, fontWeight: "700" }}>
            {net >= 0 ? "+" : "−"}
            {formatMoney(Math.abs(net))}
          </Text>
        </Glass>
      </View>

      {bars.length > 1 && (
        <Glass>
          <Title>Spending trend</Title>
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-end",
              gap: 3,
              height: 90,
            }}
          >
            {bars.map(([k, v]) => (
              <View
                key={k}
                style={{
                  flex: 1,
                  height: Math.max(3, (v / maxBar) * 90),
                  borderRadius: 3,
                  backgroundColor: Brand.sage,
                }}
              />
            ))}
          </View>
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <Text style={{ color: a(Brand.sage, 0.6), fontSize: 11 }}>
              {bars[0][0]}
            </Text>
            <Text style={{ color: a(Brand.sage, 0.6), fontSize: 11 }}>
              {bars[bars.length - 1][0]}
            </Text>
          </View>
        </Glass>
      )}

      {!!cats.length && (
        <Glass>
          <Title>Top spending</Title>
          {cats.map((c, i) => (
            <View key={i} style={{ gap: 4 }}>
              <Line left={c.category} right={formatMoney(n(c.spent))} />
              <Bar pct={n(c.spent) / maxCat} />
            </View>
          ))}
        </Glass>
      )}

      <Glass onPress={() => router.push("/crud/accounts")}>
        <Title>Accounts</Title>
        {!balances.length && <Muted>No accounts yet. Tap to add one.</Muted>}
        {balances.map((b) => (
          <Line key={b.id} left={b.name} right={formatMoney(n(b.balance))} />
        ))}
      </Glass>

      {!!budgets.length && (
        <Glass onPress={() => router.push("/crud/budgets")}>
          <Title>Budgets (this month)</Title>
          {budgets.map((b) => {
            const spent = n(b.spent),
              lim = n(b.monthly_limit);
            return (
              <View key={b.id} style={{ gap: 4 }}>
                <Line
                  left={b.category}
                  right={`${formatMoney(spent)} / ${formatMoney(lim)}`}
                  danger={spent > lim}
                />
                <Bar pct={spent / lim} />
              </View>
            );
          })}
        </Glass>
      )}

      {!!debts.length && (
        <Glass onPress={() => router.push("/crud/debts")}>
          <Title>Debts</Title>
          {debts.map((d) => (
            <Line
              key={d.id}
              left={`${d.direction === "i_owe" ? "I owe" : "Owes me"} · ${d.person}`}
              right={formatMoney(n(d.remaining))}
            />
          ))}
        </Glass>
      )}
    </Page>
  );
}
