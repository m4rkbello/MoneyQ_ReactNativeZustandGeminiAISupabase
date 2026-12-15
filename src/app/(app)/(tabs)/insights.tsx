import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { supabase } from "@/lib/supabase";
import { useAiInsights } from "@/stores";

export default function Insights() {
  const c = useBrand();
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
        const detail = res?.text
          ? `${res.status}: ${await res.text()}`
          : error.message;
        console.log("Insights error", detail);
        setError(detail);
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
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Pressable
        onPress={generate}
        disabled={busy}
        style={{
          margin: 16,
          backgroundColor: c.button,
          borderRadius: 12,
          padding: 14,
          alignItems: "center",
          opacity: busy ? 0.6 : 1,
        }}
      >
        <Text style={{ color: c.buttonText, fontWeight: "700" }}>
          {busy ? "Analyzing…" : "Generate new insights"}
        </Text>
      </Pressable>
      {!!error && (
        <Text style={{ color: c.error, marginHorizontal: 16 }}>{error}</Text>
      )}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={[{ padding: 16, gap: 10 }, contentWidth]}
        onRefresh={() => useAiInsights.getState().fetch("refresh")}
        refreshing={false}
        ListEmptyComponent={
          <Text style={{ color: c.placeholder, textAlign: "center" }}>
            No insights yet.
          </Text>
        }
        renderItem={({ item }) => (
          <View
            style={{
              backgroundColor: c.card,
              borderColor: c.border,
              borderWidth: 1,
              borderRadius: 14,
              padding: 14,
              gap: 4,
            }}
          >
            <Text style={{ color: c.text, fontWeight: "700" }}>
              {item.title}
            </Text>
            <Text style={{ color: c.placeholder }}>{item.summary}</Text>
          </View>
        )}
      />
    </View>
  );
}
