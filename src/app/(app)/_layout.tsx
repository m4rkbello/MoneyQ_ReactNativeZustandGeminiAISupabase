import { Stack } from "expo-router";
import { View } from "react-native";

import { Background } from "@/components/glass";
import { Brand } from "@/constants/brand";

export default function AppLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "transparent" },
          animation: "fade",
        }}
      />
    </View>
  );
}
