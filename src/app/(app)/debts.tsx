import { useState } from "react";
import CrudScreen from "../../components/CrudScreen";
import QuickAmount from "../../components/QuickAmount";
import { Btn, Progress } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";
import { money, notify, sumBy } from "../../lib/util";

const DIR = [
  { label: "I owe", value: "i_owe" },
  { label: "Owed to me", value: "owed_to_me" },
];

export default function Debts() {
  const [target, setTarget] = useState<{ row: any; reload: () => void } | null>(
    null,
  );
  return (
    <>
      <CrudScreen
        table="debts"
        orderBy={{ column: "due_on", ascending: true }}
        defaults={{ direction: "i_owe" }}
        searchKeys={["person"]}
        filters={[{ key: "direction", label: "debts", options: DIR }]}
        fields={[
          { key: "person", label: "Person", type: "text", required: true },
          {
            key: "direction",
            label: "Direction",
            type: "select",
            required: true,
            options: DIR,
          },
          { key: "principal", label: "Amount", type: "number", required: true },
          { key: "due_on", label: "Due date", type: "date" },
        ]}
        afterLoad={async (rows) => {
          const paid = await sumBy("debt_payments", "debt_id");
          return rows.map((r) => ({ ...r, paid: paid[r.id] ?? 0 }));
        }}
        renderTitle={(r) => r.person}
        renderSub={(r) =>
          `${r.direction === "i_owe" ? "I owe" : "Owes me"} · paid ${money(r.paid)} of ${money(Number(r.principal))}${r.due_on ? " · due " + r.due_on : ""}`
        }
        renderRight={(r) => ({
          text: money(Math.max(Number(r.principal) - r.paid, 0)),
          color: r.direction === "i_owe" ? colors.danger : colors.ok,
        })}
        renderExtra={(r) => (
          <Progress
            value={r.paid}
            max={Number(r.principal)}
            color={colors.primary}
          />
        )}
        rowActions={(row, reload) => (
          <Btn
            label="Record payment"
            onPress={() => setTarget({ row, reload })}
          />
        )}
      />
      <QuickAmount
        visible={!!target}
        title={`Payment · ${target?.row.person ?? ""}`}
        onClose={() => setTarget(null)}
        onSubmit={async (amount) => {
          const { error } = await supabase
            .from("debt_payments")
            .insert({ debt_id: target!.row.id, amount });
          if (error) notify("Could not save", error.message);
          target?.reload();
          setTarget(null);
        }}
      />
    </>
  );
}
