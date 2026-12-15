import { Link } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { Background, Glass } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { signInWithGoogle } from "@/lib/google";
import { supabase } from "@/lib/supabase";

export default function Register() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={s.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={s.header}>
            <Image
              source={require("../../../assets/images/icon.png")} // update to your logo path
              style={s.logo}
              resizeMode="contain"
            />
            <Text style={s.brand}>MoneyQ</Text>
            <Text style={s.title}>Register</Text>
          </View>

          <Glass contentStyle={{ padding: 20, gap: 14 }}>
            {!!error && <Text style={s.error}>{error}</Text>}
            {!!message && <Text style={s.message}>{message}</Text>}

            <TextInput
              style={s.input}
              placeholder="Email"
              placeholderTextColor={a(Brand.sage, 0.55)}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />

            <TextInput
              style={s.input}
              placeholder="Password"
              placeholderTextColor={a(Brand.sage, 0.55)}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Pressable
              disabled={busy}
              onPress={() =>
                run(async () => {
                  const { data, error } = await supabase.auth.signUp({
                    email: email.trim(),
                    password,
                  });
                  if (error) throw error;
                  if (!data.session)
                    setMessage("Check your email to confirm, then log in.");
                })
              }
              style={({ pressed }) => [
                s.btn,
                (pressed || busy) && { opacity: 0.75 },
              ]}
            >
              {busy ? (
                <ActivityIndicator color={Brand.aubergine} />
              ) : (
                <Text style={s.btnText}>Create account</Text>
              )}
            </Pressable>

            <Pressable
              disabled={busy}
              onPress={() => run(signInWithGoogle)}
              style={({ pressed }) => [
                s.btnOutline,
                (pressed || busy) && { opacity: 0.75 },
              ]}
            >
              <Text style={s.btnOutlineText}>Sign up with Google</Text>
            </Pressable>

            <View style={s.links}>
              <Link href="/login" style={s.link}>
                Back to log in
              </Link>
            </View>
          </Glass>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    gap: 8,
  },
  header: {
    alignItems: "center",
    marginBottom: 16,
    gap: 6,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 20,
  },
  brand: {
    color: Brand.sage,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
  },
  title: {
    color: a(Brand.sage, 0.8),
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  input: {
    backgroundColor: a(Brand.aubergine, 0.55),
    borderWidth: 1,
    borderColor: a(Brand.sage, 0.35),
    borderRadius: 14,
    padding: 14,
    color: Brand.sage,
    fontSize: 15,
  },
  btn: {
    backgroundColor: Brand.sage,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  btnText: {
    color: Brand.aubergine,
    fontWeight: "700",
    fontSize: 16,
  },
  btnOutline: {
    backgroundColor: a(Brand.sage, 0.1),
    borderWidth: 1,
    borderColor: Brand.sage,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  btnOutlineText: {
    color: Brand.sage,
    fontWeight: "700",
    fontSize: 15,
  },
  links: {
    alignItems: "center",
    marginTop: 4,
  },
  link: {
    color: Brand.sage,
    fontSize: 14,
    fontWeight: "600",
  },
  error: {
    color: Brand.sage,
    backgroundColor: a(Brand.aubergine, 0.8),
    borderWidth: 1,
    borderColor: Brand.sage,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
  },
  message: {
    color: Brand.sage,
    backgroundColor: a(Brand.sage, 0.12),
    borderWidth: 1,
    borderColor: a(Brand.sage, 0.4),
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
  },
});
