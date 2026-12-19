import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import SecuritySection from "../../components/SecuritySection";
import { Btn, Chip } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { colors, useResponsive } from "../../lib/theme";
import { notify } from "../../lib/util";

const CURRENCIES = ["PHP", "USD", "EUR", "JPY", "SGD", "AUD", "GBP"];

export default function Settings() {
  const { s, contentMax } = useResponsive();
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("PHP");

  useFocusEffect(
    useCallback(() => {
      (async () => {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        if (data) {
          setName(data.full_name ?? "");
          setCurrency(data.currency ?? "PHP");
        }
      })();
    }, []),
  );

  const save = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("profiles")
      .upsert({ id: user.id, full_name: name || null, currency });
    notify(
      error ? "Could not save" : "Saved",
      error?.message ?? "Your profile was updated.",
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: s(16) }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={{
          width: "100%",
          maxWidth: Math.min(contentMax ?? 560, 560),
          alignSelf: "center",
        }}
      >
        <Text style={{ color: colors.sub, fontSize: s(12), marginBottom: 6 }}>
          Full name
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholderTextColor={colors.sub}
          style={{
            backgroundColor: colors.card,
            color: colors.text,
            borderRadius: 10,
            padding: s(12),
            fontSize: s(15),
            marginBottom: 18,
          }}
        />
        <Text style={{ color: colors.sub, fontSize: s(12), marginBottom: 6 }}>
          Currency
        </Text>
        <View
          style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 14 }}
        >
          {CURRENCIES.map((c) => (
            <Chip
              key={c}
              label={c}
              active={currency === c}
              onPress={() => setCurrency(c)}
            />
          ))}
        </View>
        <Btn label="Save profile" onPress={save} />
        <SecuritySection />
      </View>
    </ScrollView>
  );
}
