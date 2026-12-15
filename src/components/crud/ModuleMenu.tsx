import { router, type Href } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { Glass } from "@/components/glass";
import { useBrand } from "@/hooks/use-brand";
import { MODULE_LIST } from "@/modules";

const HIDDEN = [
  "transactions",
  "accounts",
  "ai_insights",
  "chat_messages",
  "push_tokens",
];

export function ModuleMenu() {
  const c = useBrand();
  return (
    <View style={{ gap: 10 }}>
      {MODULE_LIST.filter((m) => !HIDDEN.includes(m.table)).map((m) => (
        <Pressable
          key={m.table}
          onPress={() => router.push(`/crud/${m.table}` as Href)}
          style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
        >
          <Glass blur={false}>
            <Text style={{ color: c.text, fontSize: 16, fontWeight: "600" }}>
              {m.title}
            </Text>
          </Glass>
        </Pressable>
      ))}
    </View>
  );
}
