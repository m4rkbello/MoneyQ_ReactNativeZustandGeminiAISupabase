import { Stack } from "expo-router";

import { BackButton } from "@/components/back-button";
import { MenuButton } from "@/components/menu-button";
import { useBrand } from "@/hooks/use-brand";

export default function CrudLayout() {
  const c = useBrand();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.card },
        headerTintColor: c.text,
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen
        name="index"
        options={({ navigation }) => ({
          title: "Manage data",
          headerLeft: ({ tintColor }) => (
            <MenuButton navigation={navigation} color={tintColor} />
          ),
        })}
      />
      <Stack.Screen
        name="[table]/index"
        options={({ navigation }) => ({
          title: "Records",
          headerLeft: ({ tintColor }) => <BackButton color={tintColor} />,
          headerRight: ({ tintColor }) => (
            <MenuButton navigation={navigation} color={tintColor} />
          ),
        })}
      />
      <Stack.Screen name="[table]/[id]" options={{ title: "Edit record" }} />
    </Stack>
  );
}
