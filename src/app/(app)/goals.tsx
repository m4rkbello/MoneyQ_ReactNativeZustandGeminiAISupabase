import { useState } from "react";
import CrudScreen from "../../components/CrudScreen";
import QuickAmount from "../../components/QuickAmount";
import { Btn, Progress } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";
import { money, notify, sumBy } from "../../lib/util";

export default function Goals() {
  const [target, setTarget] = useState<{ row: any; reload: () => void } | null>(
    null,
  );
  return (
    <>
      <CrudScreen
        table="goals"
        orderBy={{ column: "due_on", ascending: true }}
        searchKeys={["name"]}
        fields={[
          { key: "name", label: "Goal", type: "text", required: true },
          {
            key: "target",
            label: "Target amount",
            type: "number",
            required: true,
          },
          { key: "due_on", label: "Due date", type: "date" },
        ]}
        afterLoad={async (rows) => {
          const saved = await sumBy("goal_contributions", "goal_id");
          return rows.map((r) => ({ ...r, saved: saved[r.id] ?? 0 }));
        }}
        renderTitle={(r) => r.name}
        renderSub={(r) =>
          `${money(r.saved)} of ${money(Number(r.target))}${r.due_on ? " · due " + r.due_on : ""}`
        }
        renderRight={(r) => ({
          text: `${Math.round((r.saved / Number(r.target)) * 100)}%`,
          color: r.saved >= r.target ? colors.ok : colors.text,
        })}
        renderExtra={(r) => (
          <Progress
            value={r.saved}
            max={Number(r.target)}
            color={colors.primary}
          />
        )}
        rowActions={(row, reload) => (
          <Btn label="Contribute" onPress={() => setTarget({ row, reload })} />
        )}
      />
      <QuickAmount
        visible={!!target}
        title={`Contribute to ${target?.row.name ?? ""}`}
        onClose={() => setTarget(null)}
        onSubmit={async (amount) => {
          const { error } = await supabase
            .from("goal_contributions")
            .insert({ goal_id: target!.row.id, amount });
          if (error) notify("Could not save", error.message);
          target?.reload();
          setTarget(null);
        }}
      />
    </>
  );
}
