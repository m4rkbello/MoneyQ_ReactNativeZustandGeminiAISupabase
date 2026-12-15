import EntityList from "@/components/EntityList";
import { peso } from "@/lib/summary";
import { budgetsService } from "@/services";
import { Stack } from "expo-router";

export default function Budgets() {
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Budgets" }} />
      <EntityList
        entity="budgets"
        service={budgetsService}
        title={(b: any) => b.category_id}
        right={(b: any) => peso(Number(b.monthly_limit))}
      />
    </>
  );
}
