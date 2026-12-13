import { type DrawerContentComponentProps } from "@react-navigation/drawer";
import { router, usePathname } from "expo-router";
import { Drawer } from "expo-router/drawer";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBrand } from "@/hooks/use-brand";
import { CRUD_TABLES } from "@/lib/crud-tables";

function Item({
  label,
  focused,
  onPress,
}: {
  label: string;
  focused: boolean;
  onPress: () => void;
}) {
  const c = useBrand();
  return (
    <Pressable
      onPress={onPress}
      style={{
        marginHorizontal: 12,
        marginVertical: 2,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 24,
        backgroundColor: focused ? c.card : "transparent",
      }}
    >
      <Text style={{ color: c.text, fontWeight: focused ? "700" : "500" }}>
        {label}
      </Text>
    </Pressable>
  );
}

function CustomDrawerContent(props: DrawerContentComponentProps) {
  const c = useBrand();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const go = (href: string) => {
    props.navigation.closeDrawer();
    router.push(href as any);
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top }}
    >
      <ScrollView>
        <Item
          label="Dashboard"
          focused={pathname === "/" || pathname === "/index"}
          onPress={() => go("/")}
        />
        <Text
          style={{
            marginTop: 16,
            marginBottom: 4,
            marginLeft: 20,
            fontSize: 12,
            fontWeight: "600",
            color: c.text,
            opacity: 0.6,
          }}
        >
          MANAGE DATA
        </Text>
        {CRUD_TABLES.map((t) => (
          <Item
            key={t.slug}
            label={t.label}
            focused={pathname === `/crud/${t.slug}`}
            onPress={() => go(`/crud/${t.slug}`)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export default function AppLayout() {
  const c = useBrand();
  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { backgroundColor: c.background },
      }}
    >
      <Drawer.Screen name="(tabs)" options={{ title: "Dashboard" }} />
      <Drawer.Screen name="crud" options={{ title: "Manage data" }} />
    </Drawer>
  );
}
