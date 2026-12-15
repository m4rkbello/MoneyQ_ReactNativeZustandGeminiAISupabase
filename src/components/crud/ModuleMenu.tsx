import { router, type Href } from "expo-router";
import { Text, View } from "react-native";

import { Glass } from "@/components/glass";
import { Brand } from "@/constants/brand";
import { MODULE_LIST } from "@/modules";

const HIDDEN = ["transactions", "push_tokens", "chat_messages", "ai_insights"];

export function ModuleMenu() {
  return (
    <View style={{ gap: 10 }}>
      {MODULE_LIST.filter((m) => !HIDDEN.includes(m.table)).map((m) => (
        <Glass
          key={m.table}
          onPress={() => router.push(`/crud/${m.table}` as Href)}
        >
          <Text style={{ color: Brand.sage, fontSize: 16, fontWeight: "600" }}>
            {m.title}
          </Text>
        </Glass>
      ))}
    </View>
  );
}
