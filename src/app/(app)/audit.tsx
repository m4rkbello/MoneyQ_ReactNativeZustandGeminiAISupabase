import CrudScreen from "../../components/CrudScreen";
import { colors } from "../../lib/theme";

const ACTIONS = ["INSERT", "UPDATE", "DELETE"].map((a) => ({
  label: a,
  value: a,
}));
const TABLES = [
  "transactions",
  "accounts",
  "categories",
  "budgets",
  "goals",
  "debts",
  "recurring_transactions",
].map((a) => ({ label: a, value: a }));

export default function Audit() {
  return (
    <CrudScreen
      table="audit_logs"
      readOnly
      orderBy={{ column: "created_at" }}
      searchKeys={["table_name", "action", "record_id"]}
      filters={[
        { key: "action", label: "actions", options: ACTIONS },
        { key: "table_name", label: "tables", options: TABLES },
      ]}
      fields={[]}
      renderTitle={(r) => `${r.action} · ${r.table_name}`}
      renderSub={(r) => new Date(r.created_at).toLocaleString()}
      renderRight={(r) => ({
        text: r.action,
        color:
          r.action === "DELETE"
            ? colors.danger
            : r.action === "INSERT"
              ? colors.ok
              : colors.warn,
      })}
    />
  );
}
