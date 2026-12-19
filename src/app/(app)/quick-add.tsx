import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View,
} from "react-native";

import { Background, Chip, Glass } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { callFn, type Draft } from "@/lib/ai";
import { supabase } from "@/lib/supabase";
import { useResponsive } from "@/lib/theme";
import { notify } from "@/lib/util";

type Opt = { id: string; name: string };

export default function QuickAdd() {
  const { s, contentMax } = useResponsive();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [amount, setAmount] = useState("");
  const [cats, setCats] = useState<Opt[]>([]);
  const [accts, setAccts] = useState<Opt[]>([]);

  useEffect(() => {
    supabase.from("categories").select("id, name").then((r) => setCats(r.data ?? []));
    supabase.from("accounts").select("id, name").then((r) => setAccts(r.data ?? []));
  }, []);

  const run = async (fn: () => Promise<{ draft: Draft }>) => {
    setBusy(true); setError("");
    try {
      const { draft: d } = await fn();
      setDraft({ ...d, account_id: d.account_id ?? accts[0]?.id ?? null });
      setAmount(d.amount ? String(d.amount) : "");
    } catch (e: any) { setError(e.message); }
    setBusy(false);
  };

  const parse = () => text.trim() && run(() => callFn("parse-expense", { text }));

  const scan = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return setError("Camera permission is needed to scan receipts.");
    const r = await ImagePicker.launchCameraAsync({ quality: 0.4, base64: true });
    if (r.canceled || !r.assets[0].base64) return;
    run(() => callFn("scan-receipt", { image_base64: r.assets[0].base64, mime: "image/jpeg" }));
  };

  const save = async () => {
    const n = Number(amount);
    if (!draft || !(n > 0)) return setError("Enter a valid amount.");
    if (!draft.account_id) return setError("Pick an account.");
    setBusy(true);
    const { error } = await supabase.from("transactions").insert({
      type: draft.type, amount: n, note: draft.note || null,
      occurred_on: draft.occurred_on, category_id: draft.category_id, account_id: draft.account_id,
    });
    setBusy(false);
    if (error) return setError(error.message);
    notify("Saved", `${draft.type === "income" ? "Income" : "Expense"} added.`);
    setDraft(null); setText(""); setAmount("");
  };

  const input = {
    backgroundColor: a(Brand.aubergine, 0.55), borderWidth: 1, borderColor: a(Brand.sage, 0.35),
    borderRadius: 14, padding: 14, color: Brand.sage, fontSize: s(15),
  } as const;

  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: s(16), gap: 14, width: "100%", maxWidth: contentMax ?? 560, alignSelf: "center" }}
        >
          <Glass contentStyle={{ gap: 12 }}>
            <Text style={{ color: "#EAF3EC", fontSize: s(18), fontWeight: "800" }}>Add with AI</Text>
            <Text style={{ color: a(Brand.sage, 0.85), fontSize: s(13) }}>
              Type it like you'd say it, e.g. “lunch 180 gcash” or “salary 25k”.
            </Text>
            <TextInput
              value={text} onChangeText={setText} onSubmitEditing={parse} returnKeyType="go"
              placeholder="coffee 120 yesterday" placeholderTextColor={a(Brand.sage, 0.55)} style={input}
            />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Pressable
                onPress={parse} disabled={busy}
                style={{ flex: 1, backgroundColor: Brand.sage, borderRadius: 14, padding: 14, alignItems: "center", opacity: busy ? 0.6 : 1 }}
              >
                {busy ? <ActivityIndicator color={Brand.aubergine} /> : (
                  <Text style={{ color: Brand.aubergine, fontWeight: "800" }}>
                    <Ionicons name="sparkles" size={15} /> Parse
                  </Text>
                )}
              </Pressable>
              {Platform.OS !== "web" && (
                <Pressable
                  onPress={scan} disabled={busy}
                  style={{ borderRadius: 14, paddingHorizontal: 18, justifyContent: "center", alignItems: "center", borderWidth: 1, borderColor: Brand.sage, backgroundColor: a(Brand.sage, 0.1) }}
                >
                  <Ionicons name="camera-outline" size={22} color={Brand.sage} />
                </Pressable>
              )}
            </View>
            {!!error && <Text selectable style={{ color: Brand.sage, fontSize: s(13) }}>⚠ {error}</Text>}
          </Glass>

          {draft && (
            <Glass contentStyle={{ gap: 12 }}>
              <Text style={{ color: "#EAF3EC", fontSize: s(16), fontWeight: "800" }}>Review &amp; save</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(["expense", "income"] as const).map((t) => (
                  <Chip key={t} label={t} active={draft.type === t} onPress={() => setDraft({ ...draft, type: t })} />
                ))}
              </View>
              <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="Amount"
                placeholderTextColor={a(Brand.sage, 0.55)} style={input} />
              <TextInput value={draft.note} onChangeText={(v) => setDraft({ ...draft, note: v })} placeholder="Note"
                placeholderTextColor={a(Brand.sage, 0.55)} style={input} />
              <Text style={{ color: a(Brand.sage, 0.85), fontSize: s(12) }}>Account</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {accts.map((x) => (
                  <Chip key={x.id} label={x.name} active={draft.account_id === x.id} onPress={() => setDraft({ ...draft, account_id: x.id })} />
                ))}
              </View>
              <Text style={{ color: a(Brand.sage, 0.85), fontSize: s(12) }}>Category</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {cats.map((x) => (
                  <Chip key={x.id} label={x.name} active={draft.category_id === x.id} onPress={() => setDraft({ ...draft, category_id: x.id })} />
                ))}
              </View>
              <Pressable onPress={save} disabled={busy}
                style={{ backgroundColor: Brand.sage, borderRadius: 14, padding: 14, alignItems: "center", opacity: busy ? 0.6 : 1 }}>
                <Text style={{ color: Brand.aubergine, fontWeight: "800", fontSize: s(16) }}>Save transaction</Text>
              </Pressable>
            </Glass>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
