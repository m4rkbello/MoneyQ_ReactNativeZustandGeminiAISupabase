import EntityList from "@/components/EntityList";
import { peso } from "@/lib/summary";
import { transactionsService } from "@/services";
import { Stack, useLocalSearchParams } from "expo-router";

export default function Transactions() {
  const { type } = useLocalSearchParams<{ type?: "income" | "expense" }>();
  const filters =
    type === "income"
      ? { type: ["income", "credit"] }
      : type === "expense"
        ? { type: ["expense", "debit"] }
        : undefined;

  return (
    <>
      <Stack.Screen
        options={{
          title:
            type === "income"
              ? "Credit (Income)"
              : type === "expense"
                ? "Debit (Expenses)"
                : "Transactions",
        }}
      />
      <EntityList
        service={transactionsService}
        filters={filters}
        title={(t: any) => t.note || t.type}
        subtitle={(t: any) => t.occurred_on}
        right={(t: any) => peso(Number(t.amount))}
        href={(id) => `/transactions/${id}`}
      />
    </>
  );
}
