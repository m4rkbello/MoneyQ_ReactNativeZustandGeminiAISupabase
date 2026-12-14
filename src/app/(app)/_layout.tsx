import { router, usePathname } from "expo-router";
import { Drawer, type DrawerContentComponentProps } from "expo-router/drawer";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useBrand } from "@/hooks/use-brand";
import { CRUD_TABLES } from "@/lib/crud-tables";
import { useAuth } from "@/stores/auth";

function UserHeader() {
  const c = useBrand();
  const user = useAuth((s) => s.session?.user);
  const meta = user?.user_metadata ?? {};
  const name = String(meta.full_name ?? meta.name ?? user?.email ?? "Guest");
  const avatar = meta.avatar_url ?? meta.picture;
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 20,
      }}
    >
      {avatar ? (
        <Image
          source={{ uri: String(avatar) }}
          style={{ width: 48, height: 48, borderRadius: 24 }}
        />
      ) : (
        <View
          style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: c.activeBg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{ color: c.activeText, fontSize: 20, fontWeight: "700" }}
          >
            {name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={1}
          style={{ color: c.text, fontSize: 16, fontWeight: "700" }}
        >
          {name}
        </Text>
        {!!user?.email && (
          <Text numberOfLines={1} style={{ color: c.text, opacity: 0.7 }}>
            {user.email}
          </Text>
        )}
      </View>
    </View>
  );
}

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
      style={({ pressed }) => ({
        marginHorizontal: 12,
        marginVertical: 2,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 24,
        backgroundColor: focused
          ? c.activeBg
          : pressed
            ? c.card
            : "transparent",
      })}
    >
      <Text
        style={{
          color: focused ? c.activeText : c.text,
          fontWeight: focused ? "700" : "500",
        }}
      >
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
  const on = (p: string) => pathname === p || pathname.startsWith(p + "/");

  return (
    <View
      style={{ flex: 1, backgroundColor: c.drawer, paddingTop: insets.top }}
    >
      <UserHeader />
      <ScrollView>
        <Item
          label="Dashboard"
          focused={pathname === "/" || pathname === "/index"}
          onPress={() => go("/")}
        />
        <Item
          label="Transactions"
          focused={on("/transactions")}
          onPress={() => go("/transactions")}
        />
        <Item
          label="Insights"
          focused={on("/insights")}
          onPress={() => go("/insights")}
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
            focused={on(`/crud/${t.slug}`)}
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
        drawerStyle: { backgroundColor: c.drawer },
      }}
    >
      <Drawer.Screen name="(tabs)" options={{ title: "Dashboard" }} />
      <Drawer.Screen name="crud" options={{ title: "Manage data" }} />
    </Drawer>
  );
}
