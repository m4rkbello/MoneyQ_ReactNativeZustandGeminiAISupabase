import CrudScreen from "../../components/CrudScreen";
import { Progress } from "../../components/ui";
import { nameMap, toOptions, useRows } from "../../lib/hooks";
import { colors } from "../../lib/theme";
import { money, monthStart, sumBy } from "../../lib/util";

export default function Budgets() {
  const cats = useRows("categories");
  const catName = nameMap(cats);
  return (
    <CrudScreen
      table="budgets"
      orderBy={{ column: "monthly_limit" }}
      searchKeys={["categoryName"]}
      filters={[]}
      fields={[
        {
          key: "category_id",
          label: "Category",
          type: "select",
          required: true,
          options: toOptions(cats.filter((c) => c.kind === "expense")),
        },
        {
          key: "monthly_limit",
          label: "Monthly limit",
          type: "number",
          required: true,
        },
      ]}
      afterLoad={async (rows) => {
        const spent = await sumBy("transactions", "category_id", (q) =>
          q.eq("type", "expense").gte("occurred_on", monthStart()),
        );
        return rows.map((r) => ({
          ...r,
          spent: spent[r.category_id] ?? 0,
          categoryName: catName[r.category_id] ?? "",
        }));
      }}
      renderTitle={(r) => catName[r.category_id] ?? "Category"}
      renderSub={(r) =>
        `${money(r.spent)} of ${money(Number(r.monthly_limit))} this month`
      }
      renderRight={(r) => ({
        text: money(Math.max(Number(r.monthly_limit) - r.spent, 0)) + " left",
        color: r.spent > r.monthly_limit ? colors.danger : colors.ok,
      })}
      renderExtra={(r) => (
        <Progress value={r.spent} max={Number(r.monthly_limit)} />
      )}
    />
  );
}
