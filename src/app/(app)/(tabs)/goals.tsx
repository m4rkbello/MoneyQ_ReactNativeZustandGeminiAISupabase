import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";

import { Bar, Chip, Glass, Muted, Page, Title } from "@/components/glass";
import { Brand } from "@/constants/brand";
import { supabase } from "@/lib/supabase";
import { formatMoney, todayLocal } from "@/utils/format";

type Row = Record<string, any>;

function status(g: Row) {
  const target = Number(g.target),
    saved = Number(g.saved),
    left = Math.max(target - saved, 0);
  if (saved >= target) return { label: "Completed", hint: "Goal reached 🎉" };
  if (!g.due_on)
    return { label: "In progress", hint: `${formatMoney(left)} to go` };
  if (g.due_on < todayLocal())
    return { label: "Overdue", hint: `${formatMoney(left)} still missing` };
  const days = Math.max(
    1,
    Math.ceil((new Date(g.due_on).getTime() - Date.now()) / 86400000),
  );
  return {
    label: "In progress",
    hint: `Save ${formatMoney((left / days) * 7)} per week to finish by ${g.due_on}`,
  };
}

export default function Goals() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("v_goal_progress")
      .select("id, name, target, saved, due_on")
      .order("name");
    setError(error?.message ?? "");
    setRows(data ?? []);
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const saved = rows.reduce((s, r) => s + Number(r.saved), 0);
  const target = rows.reduce((s, r) => s + Number(r.target), 0);

  return (
    <Page title="Goals" subtitle="Savings and goal status" onRefresh={load}>
      {!!error && <Text style={{ color: "#FF8A80" }}>{error}</Text>}
      <Glass>
        <Muted>Total saved</Muted>
        <Text style={{ color: Brand.sage, fontSize: 28, fontWeight: "800" }}>
          {formatMoney(saved)}
        </Text>
        <Bar pct={target ? saved / target : 0} />
        <Muted>{`of ${formatMoney(target)} across ${rows.length} goal${rows.length === 1 ? "" : "s"}`}</Muted>
      </Glass>

      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Chip
          label="+ New goal"
          onPress={() => router.push("/crud/goals/new")}
        />
        <Chip
          label="+ Add savings"
          onPress={() => router.push("/crud/goal_contributions/new")}
        />
      </View>

      {!rows.length && (
        <Muted>No goals yet. Create one to start tracking.</Muted>
      )}
      {rows.map((g) => {
        const s = status(g);
        const pct = Number(g.target) ? Number(g.saved) / Number(g.target) : 0;
        return (
          <Glass key={g.id} onPress={() => router.push(`/crud/goals/${g.id}`)}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Title>{g.name}</Title>
              <Text style={{ color: Brand.sage, fontWeight: "700" }}>
                {Math.round(pct * 100)}%
              </Text>
            </View>
            <Bar pct={pct} />
            <Text style={{ color: Brand.sage }}>
              {formatMoney(Number(g.saved))} / {formatMoney(Number(g.target))}
            </Text>
            <Muted>{`${s.label} · ${s.hint}`}</Muted>
          </Glass>
        );
      })}
    </Page>
  );
}
