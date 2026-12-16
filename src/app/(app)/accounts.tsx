import CrudScreen from "../../components/CrudScreen";
import { supabase } from "../../lib/supabase";
import { colors } from "../../lib/theme";
import { computeBalances, money } from "../../lib/util";

const TYPES = [
  { label: "Cash", value: "cash" },
  { label: "Bank", value: "bank" },
  { label: "E-wallet", value: "ewallet" },
  { label: "Credit", value: "credit" },
];

export default function Accounts() {
  return (
    <CrudScreen
      table="accounts"
      orderBy={{ column: "created_at", ascending: true }}
      defaults={{ type: "cash", opening_balance: "0" }}
      searchKeys={["name", "type"]}
      filters={[{ key: "type", label: "types", options: TYPES }]}
      fields={[
        {
          key: "name",
          label: "Name",
          type: "text",
          required: true,
          placeholder: "e.g. GCash",
        },
        {
          key: "type",
          label: "Type",
          type: "select",
          required: true,
          options: TYPES,
        },
        {
          key: "opening_balance",
          label: "Opening balance",
          type: "number",
          required: true,
        },
      ]}
      afterLoad={async (rows) => {
        const { data } = await supabase
          .from("transactions")
          .select("account_id,to_account_id,type,amount")
          .limit(10000);
        const bal = computeBalances(rows, data ?? []);
        return rows.map((r) => ({ ...r, balance: bal[r.id] ?? 0 }));
      }}
      renderTitle={(r) => r.name}
      renderSub={(r) => TYPES.find((t) => t.value === r.type)?.label ?? r.type}
      renderRight={(r) => ({
        text: money(r.balance),
        color: r.balance < 0 ? colors.danger : colors.text,
      })}
    />
  );
}
