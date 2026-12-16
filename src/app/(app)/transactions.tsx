import CrudScreen from "../../components/CrudScreen";
import { nameMap, toOptions, useRows } from "../../lib/hooks";
import { colors } from "../../lib/theme";
import { money, today } from "../../lib/util";

const TYPES = [
  { label: "Income", value: "income" },
  { label: "Expense", value: "expense" },
  { label: "Transfer", value: "transfer" },
];

export default function Transactions() {
  const accounts = useRows("accounts");
  const cats = useRows("categories");
  const accName = nameMap(accounts);
  const catName = nameMap(cats);

  return (
    <CrudScreen
      table="transactions"
      orderBy={{ column: "occurred_on" }}
      defaults={{ type: "expense", occurred_on: today() }}
      searchKeys={["note", "type", "occurred_on"]}
      filters={[
        { key: "type", label: "types", options: TYPES },
        { key: "account_id", label: "accounts", options: toOptions(accounts) },
        { key: "category_id", label: "categories", options: toOptions(cats) },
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
          key: "to_account_id",
          label: "To account",
          type: "select",
          required: true,
          visibleIf: (v) => v.type === "transfer",
          options: (v) =>
            toOptions(accounts.filter((a) => a.id !== v.account_id)),
        },
        {
          key: "category_id",
          label: "Category",
          type: "select",
          visibleIf: (v) => v.type !== "transfer",
          options: (v) => toOptions(cats.filter((c) => c.kind === v.type)),
        },
        { key: "amount", label: "Amount", type: "number", required: true },
        { key: "occurred_on", label: "Date", type: "date", required: true },
        { key: "note", label: "Note", type: "multiline" },
        // After running supabase/migrations.sql you can add:
        // { key: 'merchant', label: 'Merchant', type: 'text' },
      ]}
      renderTitle={(r) =>
        r.note ||
        (r.type === "transfer"
          ? "Transfer"
          : (catName[r.category_id] ?? r.type))
      }
      renderSub={(r) =>
        `${r.occurred_on} · ${accName[r.account_id] ?? "—"}${r.type === "transfer" ? " → " + (accName[r.to_account_id] ?? "—") : catName[r.category_id] ? " · " + catName[r.category_id] : ""}`
      }
      renderRight={(r) => ({
        text: `${r.type === "expense" ? "-" : r.type === "income" ? "+" : ""}${money(Number(r.amount))}`,
        color:
          r.type === "income"
            ? colors.ok
            : r.type === "expense"
              ? colors.danger
              : colors.text,
      })}
    />
  );
}
