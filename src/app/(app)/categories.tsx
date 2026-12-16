import CrudScreen from "../../components/CrudScreen";
import { colors } from "../../lib/theme";

const KINDS = [
  { label: "Income", value: "income" },
  { label: "Expense", value: "expense" },
];

export default function Categories() {
  return (
    <CrudScreen
      table="categories"
      orderBy={{ column: "name", ascending: true }}
      defaults={{ kind: "expense" }}
      searchKeys={["name", "kind"]}
      filters={[{ key: "kind", label: "kinds", options: KINDS }]}
      fields={[
        { key: "name", label: "Name", type: "text", required: true },
        {
          key: "kind",
          label: "Kind",
          type: "select",
          required: true,
          options: KINDS,
        },
      ]}
      renderTitle={(r) => r.name}
      renderRight={(r) => ({
        text: r.kind,
        color: r.kind === "income" ? colors.ok : colors.danger,
      })}
    />
  );
}
