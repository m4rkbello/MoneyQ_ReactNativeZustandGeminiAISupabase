import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";

import { ModuleMenu } from "@/components/crud/ModuleMenu";
import { Glass, ScreenHeader } from "@/components/ui";
import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { googleSignOut } from "@/lib/google";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";

export default function More() {
  const c = useBrand();
  const user = useAuth((s) => s.session?.user);
  const m = user?.user_metadata ?? {};
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="More" />
      <ScrollView
        contentContainerStyle={[
          { padding: 16, paddingBottom: 130, gap: 16 },
          contentWidth,
        ]}
      >
        <Glass>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>
            {String(m.full_name ?? m.name ?? "My account")}
          </Text>
          <Text style={{ color: c.placeholder }}>{user?.email}</Text>
        </Glass>
        <ModuleMenu />
        <Glass onPress={() => router.push("/history")}>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>
            History
          </Text>
          <Text style={{ color: c.placeholder, fontSize: 13 }}>
            Recent activity log
          </Text>
        </Glass>
        <Pressable
          onPress={async () => {
            await googleSignOut();
            await supabase.auth.signOut();
          }}
          style={{ alignItems: "center", padding: 14 }}
        >
          <Text style={{ color: c.error, fontWeight: "700" }}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
