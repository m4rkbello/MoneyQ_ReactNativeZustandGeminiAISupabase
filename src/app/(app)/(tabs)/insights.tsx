import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import { Glass, ScreenHeader } from "@/components/glass";
import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import { useFirstName } from "@/hooks/use-first-name";
import { supabase } from "@/lib/supabase";
import { useAiInsights } from "@/stores";
import { cap } from "@/utils/format";

export default function MoneyQAI() {
  const c = useBrand();
  const name = useFirstName();
  const items = useAiInsights((s) => s.items);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const generate = async () => {
    const last = items[0] ? Date.parse(items[0].created_at) : 0;
    const wait = Math.ceil(60 - (Date.now() - last) / 1000);
    if (wait > 0)
      return setError(`Please wait ${wait}s before asking MoneyQ AI again.`);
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
    <View style={{ flex: 1 }}>
      <ScreenHeader title="MoneyQ AI" subtitle={`Your money coach, ${name}`} />
      <Pressable
        onPress={generate}
        disabled={busy}
        style={{
          margin: 16,
          backgroundColor: c.button,
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          opacity: busy ? 0.6 : 1,
        }}
      >
        <Text style={{ color: c.buttonText, fontWeight: "700" }}>
          {busy ? "Analyzing…" : "✨ Analyze my finances"}
        </Text>
      </Pressable>
      {!!error && (
        <Text style={{ color: c.error, marginHorizontal: 16 }}>{error}</Text>
      )}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={[
          { padding: 16, paddingBottom: 130, gap: 10 },
          contentWidth,
        ]}
        onRefresh={() => useAiInsights.getState().fetch("refresh")}
        refreshing={false}
        ListEmptyComponent={
          <Text style={{ color: c.placeholder, textAlign: "center" }}>
            No insights yet. Tap the button above.
          </Text>
        }
        renderItem={({ item }) => (
          <Glass blur={false} contentStyle={{ gap: 4 }}>
            <Text style={{ color: c.link, fontSize: 12, fontWeight: "700" }}>
              {cap(item.kind).toUpperCase()}
            </Text>
            <Text style={{ color: c.text, fontWeight: "700", fontSize: 16 }}>
              {item.title}
            </Text>
            <Text style={{ color: c.text, opacity: 0.8 }}>{item.summary}</Text>
          </Glass>
        )}
      />
    </View>
  );
}
