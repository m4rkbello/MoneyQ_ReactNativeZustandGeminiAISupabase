import EntityList from "@/components/EntityList";
import { goalsService } from "@/services";
import { Stack } from "expo-router";

export default function Goals() {
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: "Goals" }} />
      <EntityList
        entity="goals"
        service={goalsService}
        title={(g: any) => g.name}
      />
    </>
  );
}
