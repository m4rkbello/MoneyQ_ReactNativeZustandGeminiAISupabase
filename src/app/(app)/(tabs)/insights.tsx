import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Glass, Muted, Page } from "@/components/glass";
import { Brand } from "@/constants/brand";
import { supabase } from "@/lib/supabase";
import { useAiInsights } from "@/stores";
import { useAuth } from "@/stores/auth";
import { firstName } from "@/utils/user";

const ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  spending: "cart-outline",
  budget: "pie-chart-outline",
  saving: "trending-up-outline",
  debt: "card-outline",
  tip: "bulb-outline",
};

export default function Insights() {
  const user = useAuth((s) => s.session?.user);
  const items = useAiInsights((s) => s.items);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.functions.invoke("generate-insights");
      if (error) {
        const res = (error as any).context;
        setError(
          res?.text ? `${res.status}: ${await res.text()}` : error.message,
        );
        return;
      }
      await useAiInsights.getState().fetch("silent");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page
      title="MoneyQ AI"
      subtitle={`Hi ${firstName(user)}, let's look at your money together`}
      onRefresh={() => useAiInsights.getState().fetch("refresh")}
    >
      <Pressable
        onPress={generate}
        disabled={busy}
        style={{
          backgroundColor: Brand.sage,
          borderRadius: 16,
          padding: 14,
          alignItems: "center",
          opacity: busy ? 0.6 : 1,
        }}
      >
        <Text style={{ color: Brand.aubergine, fontWeight: "800" }}>
          {busy
            ? "MoneyQ AI is thinking…"
            : "✨ Ask MoneyQ AI for new insights"}
        </Text>
      </Pressable>

      {!!error && <Text style={{ color: "#FF8A80" }}>{error}</Text>}
      {!items.length && !error && (
        <Muted>No insights yet. Tap the button above.</Muted>
      )}

      {items.map((i) => (
        <Glass key={i.id}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Ionicons
              name={ICONS[i.kind] ?? "sparkles-outline"}
              size={18}
              color={Brand.sage}
            />
            <Text style={{ color: Brand.sage, fontWeight: "700", flex: 1 }}>
              {i.title}
            </Text>
            <Muted>{i.created_at.slice(0, 10)}</Muted>
          </View>
          <Muted>{i.summary}</Muted>
        </Glass>
      ))}
    </Page>
  );
}
