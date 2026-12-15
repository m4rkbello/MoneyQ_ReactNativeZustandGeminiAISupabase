import { useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import { Glass, ScreenHeader } from "@/components/ui";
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
  const [show, setShow] = useState(false);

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
        const details = res?.text
          ? `${res.status}: ${await res.text()}`
          : error.message;
        throw new Error(details);
      }
      await useAiInsights.getState().fetch("silent");
      setShow(true);
    } catch (e: any) {
      const msg = String(e?.message ?? "");
      if (
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("busy")
      ) {
        setError(
          "MoneyQ AI is busy right now. Please tap again in a few seconds.",
        );
      } else if (msg.includes("wait a minute") || msg.includes("429")) {
        setError("Please wait a minute before asking MoneyQ AI again.");
      } else {
        setError("Couldn't generate insights right now. Please try again.");
      }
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
        data={show ? items : []}
        keyExtractor={(i) => i.id}
        contentContainerStyle={[
          { padding: 16, paddingBottom: 130, gap: 10 },
          contentWidth,
        ]}
        onRefresh={() => useAiInsights.getState().fetch("refresh")}
        refreshing={false}
        ListEmptyComponent={
          <Text style={{ color: c.placeholder, textAlign: "center" }}>
            Tap the button above to generate fresh insights.
          </Text>
        }
        renderItem={({ item }) => (
          <Glass blur={false} contentStyle={{ gap: 4 }}>
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text style={{ color: c.link, fontSize: 12, fontWeight: "700" }}>
                {cap(item.kind).toUpperCase()}
              </Text>
              {!!item.model && (
                <Text style={{ color: c.placeholder, fontSize: 11 }}>
                  {item.model}
                </Text>
              )}
            </View>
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
