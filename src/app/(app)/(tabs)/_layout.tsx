import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Tabs } from "expo-router";
import { StyleSheet } from "react-native";

import { Brand, a } from "@/constants/brand";
import { usePushToken } from "@/hooks/use-push-token";
import { useRealtime } from "@/hooks/useRealtime";
import { useAuth } from "@/stores/auth";

const icon =
  (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={name} size={size} color={color} />
  );

export default function TabsLayout() {
  const uid = useAuth((s) => s.session?.user.id);
  useRealtime(uid);
  usePushToken(uid);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "transparent" },
        tabBarActiveTintColor: Brand.sage,
        tabBarInactiveTintColor: a(Brand.sage, 0.5),
        tabBarStyle: {
          position: "absolute",
          backgroundColor: "transparent",
          borderTopColor: a(Brand.sage, 0.25),
          elevation: 0,
        },
        tabBarBackground: () => (
          <BlurView
            intensity={40}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Home", tabBarIcon: icon("home") }}
      />
      <Tabs.Screen
        name="transactions"
        options={{ title: "Transactions", tabBarIcon: icon("swap-vertical") }}
      />
      <Tabs.Screen
        name="accounts"
        options={{ title: "Accounts", tabBarIcon: icon("wallet") }}
      />
      <Tabs.Screen
        name="insights"
        options={{ title: "MoneyQ AI", tabBarIcon: icon("sparkles") }}
      />
      <Tabs.Screen
        name="more"
        options={{ title: "More", tabBarIcon: icon("grid") }}
      />
    </Tabs>
  );
}
