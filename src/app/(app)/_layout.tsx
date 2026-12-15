import { Stack } from "expo-router";
import { View } from "react-native";

import { Background } from "@/components/glass";

export default function AppLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Background />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
        }}
      />
    </View>
  );
}
