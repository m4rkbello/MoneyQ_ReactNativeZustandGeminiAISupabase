import CrudScreen from "../../components/CrudScreen";
import { Btn } from "../../components/ui";
import { nameMap, toOptions, useRows } from "../../lib/hooks";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";
import { addInterval, money, notify, today } from "../../lib/util";

const TYPES = [
  { label: "Income", value: "income" },
  { label: "Expense", value: "expense" },
];
const EVERY = [
  { label: "Daily", value: "1 day" },
  { label: "Weekly", value: "7 days" },
  { label: "Monthly", value: "1 mon" },
  { label: "Yearly", value: "1 year" },
];

export default function Recurring() {
  const accounts = useRows("accounts");
  const cats = useRows("categories");
  const accName = nameMap(accounts);
  const catName = nameMap(cats);

  return (
    <CrudScreen
      table="recurring_transactions"
      orderBy={{ column: "next_run", ascending: true }}
      defaults={{
        type: "expense",
        every: "1 mon",
        next_run: today(),
        active: true,
      }}
      searchKeys={["note", "type"]}
      filters={[
        { key: "type", label: "types", options: TYPES },
        {
          key: "active",
          label: "states",
          options: [
            { label: "Active", value: "true" },
            { label: "Paused", value: "false" },
          ],
        },
      ]}
      fields={[
        {
          key: "type",
          label: "Type",
          type: "select",
          required: true,
          options: TYPES,
        },
        {
          key: "account_id",
          label: "Account",
          type: "select",
          required: true,
          options: toOptions(accounts),
        },
        {
          key: "category_id",
          label: "Category",
          type: "select",
          options: (v) => toOptions(cats.filter((c) => c.kind === v.type)),
        },
        { key: "amount", label: "Amount", type: "number", required: true },
        {
          key: "every",
          label: "Repeats",
          type: "select",
          required: true,
          options: EVERY,
        },
        { key: "next_run", label: "Next run", type: "date", required: true },
        { key: "note", label: "Note", type: "text" },
        { key: "active", label: "Active", type: "switch" },
      ]}
      renderTitle={(r) => r.note || catName[r.category_id] || r.type}
      renderSub={(r) =>
        `${EVERY.find((e) => e.value === r.every)?.label ?? r.every} · next ${r.next_run} · ${accName[r.account_id] ?? "—"}${r.active ? "" : " · paused"}`
      }
      renderRight={(r) => ({
        text: money(Number(r.amount)),
        color: r.type === "income" ? colors.ok : colors.danger,
      })}
      rowActions={(r, reload) => (
        <Btn
          label="Run now"
          kind="ghost"
          onPress={async () => {
            const { error } = await supabase.from("transactions").insert({
              account_id: r.account_id,
              category_id: r.category_id,
              type: r.type,
              amount: r.amount,
              note: r.note,
              occurred_on: today(),
            });
            if (error) return notify("Could not run", error.message);
            await supabase
              .from("recurring_transactions")
              .update({ next_run: addInterval(r.next_run, r.every) })
              .eq("id", r.id);
            reload();
          }}
        />
      )}
    />
  );
}
