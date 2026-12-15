import { Pressable, Text } from "react-native";

import { ModuleMenu } from "@/components/crud/ModuleMenu";
import { Glass, Muted, Page } from "@/components/glass";
import { Brand } from "@/constants/brand";
import { googleSignOut } from "@/lib/google";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";
import { firstName } from "@/utils/";

export default function More() {
  const user = useAuth((s) => s.session?.user);
  return (
    <Page title="More" subtitle="Manage your data">
      <Glass>
        <Text style={{ color: Brand.sage, fontSize: 18, fontWeight: "700" }}>
          {firstName(user)}
        </Text>
        <Muted>{user?.email ?? ""}</Muted>
      </Glass>
      <ModuleMenu />
      <Pressable
        onPress={async () => {
          await googleSignOut();
          await supabase.auth.signOut();
        }}
        style={{ alignItems: "center", padding: 14 }}
      >
        <Text style={{ color: "#FF8A80", fontWeight: "700" }}>Sign out</Text>
      </Pressable>
    </Page>
  );
}
