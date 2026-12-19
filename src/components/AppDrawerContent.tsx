import { Ionicons } from "@expo/vector-icons";
import {
  DrawerContentScrollView,
  type DrawerContentComponentProps,
} from "@react-navigation/drawer";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { supabase } from "../lib/supabase";
import { colors, useResponsive } from "../lib/theme";

export const MENU: {
  title: string;
  items: {
    name: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[];
}[] = [
  {
    title: "Overview",
    items: [{ name: "index", label: "Home", icon: "home-outline" }],
  },
  {
    title: "Money",
    items: [
      {
        name: "transactions",
        label: "Transactions",
        icon: "swap-vertical-outline",
      },
      { name: "accounts", label: "Accounts", icon: "wallet-outline" },
      { name: "categories", label: "Categories", icon: "pricetags-outline" },
      { name: "recurring", label: "Recurring", icon: "repeat-outline" },
    ],
  },
  {
    title: "Plan",
    items: [
      { name: "budgets", label: "Budgets", icon: "pie-chart-outline" },
      { name: "goals", label: "Goals", icon: "flag-outline" },
      { name: "debts", label: "Debts", icon: "people-outline" },
    ],
  },
  {
    title: "Smart",
    items: [
      { name: "insights", label: "MoneyQ AI", icon: "sparkles-outline" },
      { name: "quick-add", label: "AI Quick add", icon: "flash-outline" },
      { name: "chat", label: "Chat", icon: "chatbubbles-outline" },
      {
        name: "notifications",
        label: "Notifications",
        icon: "notifications-outline",
      },
    ],
  },
  {
    title: "System",
    items: [
      { name: "crud", label: "All records", icon: "grid-outline" },
      { name: "audit", label: "Audit history", icon: "time-outline" },
      { name: "settings", label: "Settings", icon: "settings-outline" },
    ],
  },
];

export default function AppDrawerContent(props: DrawerContentComponentProps) {
  const { state, navigation } = props;
  const { s, isTablet } = useResponsive();
  const [email, setEmail] = useState("");
  const current = state.routes[state.index]?.name;

  useEffect(() => {
    supabase.auth
      .getUser()
      .then(({ data }) => setEmail(data.user?.email ?? ""));
  }, []);

  const go = (name: string) => {
    navigation.navigate(name);
    if (!isTablet) navigation.closeDrawer();
  };
  const back = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate("index");
    if (!isTablet) navigation.closeDrawer();
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={{ paddingBottom: 24 }}
      style={{ backgroundColor: colors.bg }}
    >
      <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
        <Text
          style={{ color: colors.text, fontSize: s(20), fontWeight: "800" }}
        >
          MoneyQ
        </Text>
        <Text style={{ color: colors.sub, fontSize: s(12) }} numberOfLines={1}>
          {email}
        </Text>
      </View>

      <Pressable
        onPress={back}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          marginHorizontal: 12,
          marginBottom: 6,
          padding: s(12),
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.border,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Ionicons name="arrow-back" size={20} color={colors.text} />
        <Text
          style={{
            color: colors.text,
            fontSize: s(15),
            marginLeft: 12,
            fontWeight: "600",
          }}
        >
          Back
        </Text>
      </Pressable>

      {MENU.map((g) => (
        <View key={g.title} style={{ marginTop: 10 }}>
          <Text
            style={{
              color: colors.sub,
              fontSize: s(12),
              paddingHorizontal: 20,
              marginBottom: 4,
            }}
          >
            {g.title}
          </Text>
          {g.items.map((it) => {
            const on = current === it.name;
            return (
              <Pressable
                key={it.name}
                onPress={() => go(it.name)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginHorizontal: 12,
                  padding: s(12),
                  borderRadius: 12,
                  backgroundColor: on ? colors.primary : "transparent",
                }}
              >
                <Ionicons name={it.icon} size={20} color={colors.text} />
                <Text
                  style={{
                    color: colors.text,
                    fontSize: s(15),
                    marginLeft: 12,
                    fontWeight: on ? "700" : "500",
                  }}
                >
                  {it.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}

      <Pressable
        onPress={() => supabase.auth.signOut()}
        style={{
          flexDirection: "row",
          alignItems: "center",
          margin: 12,
          marginTop: 22,
          padding: s(12),
        }}
      >
        <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        <Text style={{ color: colors.danger, fontSize: s(15), marginLeft: 12 }}>
          Sign out
        </Text>
      </Pressable>
    </DrawerContentScrollView>
  );
}
