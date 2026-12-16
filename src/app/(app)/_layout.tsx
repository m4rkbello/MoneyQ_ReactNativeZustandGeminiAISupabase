import { Ionicons } from "@expo/vector-icons";
import { Drawer } from "expo-router/drawer";
import { useEffect } from "react";
import { useRealtime } from "@/hooks/useRealtime";
import { useAuth } from "@/stores/auth";
import { Pressable, View } from "react-native";
import AppDrawerContent, { MENU } from "../../components/AppDrawerContent";
import { registerPushToken } from "../../lib/push";
import { colors, useResponsive } from "../../lib/theme";

export default function AppLayout() {
  const { width, isTablet, s } = useResponsive();
  useRealtime(useAuth((st) => st.session?.user.id));
  useEffect(() => {
    registerPushToken();
  }, []);

  return (
    <Drawer
      drawerContent={(p) => <AppDrawerContent {...p} />}
      backBehavior="history"
      screenOptions={({ navigation }) => ({
        drawerType: isTablet ? "permanent" : "front",
        swipeEdgeWidth: 40,
        drawerStyle: {
          width: isTablet ? 300 : Math.min(320, Math.round(width * 0.82)),
          backgroundColor: colors.bg,
          borderRightWidth: 0,
        },
        overlayColor: "#000a",
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        headerTitleStyle: { fontSize: s(17), fontWeight: "700" },
        sceneStyle: { backgroundColor: colors.bg },
        headerLeft: () => (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 8,
            }}
          >
            {!isTablet && (
              <Pressable
                hitSlop={8}
                onPress={() => navigation.toggleDrawer()}
                style={{ padding: 6 }}
              >
                <Ionicons name="menu" size={26} color={colors.text} />
              </Pressable>
            )}
            {navigation.canGoBack() && (
              <Pressable
                hitSlop={8}
                onPress={() => navigation.goBack()}
                style={{ padding: 6 }}
              >
                <Ionicons name="arrow-back" size={24} color={colors.text} />
              </Pressable>
            )}
          </View>
        ),
      })}
    >
      {MENU.flatMap((g) => g.items).map((it) => (
        <Drawer.Screen
          key={it.name}
          name={it.name}
          options={{ title: it.label, headerShown: it.name !== "crud" }}
        />
      ))}
    </Drawer>
  );
}
