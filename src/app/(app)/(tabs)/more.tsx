import { Pressable, ScrollView, Text } from "react-native";

import { ModuleMenu } from "@/components/crud/ModuleMenu";
import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { googleSignOut } from "@/lib/google";
import { supabase } from "@/lib/supabase";

export default function More() {
  const c = useBrand();
  return (
    <ScrollView
      contentContainerStyle={[{ padding: 16, gap: 16 }, contentWidth]}
    >
      <ModuleMenu />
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
  );
}
