import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  useColorScheme,
  View,
} from "react-native";

import { AuthColors } from "@/constants/brand";

export function useAuthColors() {
  return AuthColors[useColorScheme() === "dark" ? "dark" : "light"];
}

export function Screen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const c = useAuthColors();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[s.brand, { color: c.accent }]}>MoneyQ</Text>
        <Text style={[s.title, { color: c.text }]}>{title}</Text>
        <View
          style={[s.card, { backgroundColor: c.card, borderColor: c.border }]}
        >
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function Field(props: TextInputProps) {
  const c = useAuthColors();
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      autoCapitalize="none"
      placeholderTextColor={c.placeholder}
      {...props}
      onFocus={(e) => {
        setFocused(true);
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        s.input,
        {
          color: c.text,
          borderColor: focused ? c.focus : c.border,
          backgroundColor: c.background,
        },
        props.style,
      ]}
    />
  );
}

export function Submit({
  label,
  onPress,
  outline,
}: {
  label: string;
  onPress: () => Promise<void>;
  outline?: boolean;
}) {
  const c = useAuthColors();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      await onPress();
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const textColor = outline ? c.text : c.buttonText;

  return (
    <View style={{ gap: 8 }}>
      {!!error && <Text style={{ color: c.error }}>{error}</Text>}
      <Pressable
        onPress={run}
        disabled={busy}
        style={({ pressed }) => [
          s.button,
          {
            backgroundColor: outline ? "transparent" : c.button,
            borderWidth: outline ? 1.5 : 0,
            borderColor: c.border,
            opacity: pressed || busy ? 0.7 : 1,
          },
        ]}
      >
        {busy ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <Text style={[s.buttonText, { color: textColor }]}>{label}</Text>
        )}
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 12 },
  brand: { fontSize: 18, fontWeight: "700", letterSpacing: 1 },
  title: { fontSize: 32, fontWeight: "700", marginBottom: 8 },
  card: { borderWidth: 1, borderRadius: 16, padding: 20, gap: 14 },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  button: { borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  buttonText: { fontSize: 16, fontWeight: "700" },
});
