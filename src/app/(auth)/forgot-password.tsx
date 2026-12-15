import { router } from "expo-router";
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
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/stores/auth";

export default function ForgotPassword() {
  const [step, setStep] = useState<"email" | "code" | "password">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e: any) {
      setError(e?.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    if (error) throw error;
    setStep("code");
  };

  const save = async () => {
    useAuth.setState({ recovering: true }); // stay here after the code signs us in
    if (step === "code") {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: "recovery",
      });
      if (error) throw error;
      setStep("password");
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    useAuth.setState({ recovering: false });
  };

  const cancel = async () => {
    if (useAuth.getState().session) await supabase.auth.signOut();
    useAuth.setState({ recovering: false });
    router.replace("/login");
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
            <Text style={s.title}>Reset password</Text>
          </View>

          <Glass contentStyle={{ padding: 20, gap: 14 }}>
            {!!error && <Text style={s.error}>{error}</Text>}

            {step === "email" && (
              <TextInput
                style={s.input}
                placeholder="Email"
                placeholderTextColor={a(Brand.sage, 0.55)}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            )}

            {step === "code" && (
              <TextInput
                style={s.input}
                placeholder="Code from email"
                placeholderTextColor={a(Brand.sage, 0.55)}
                keyboardType="number-pad"
                value={code}
                onChangeText={setCode}
              />
            )}

            {step !== "email" && (
              <TextInput
                style={s.input}
                placeholder="New password"
                placeholderTextColor={a(Brand.sage, 0.55)}
                secureTextEntry
                value={password}
                onChangeText={setPassword}
              />
            )}

            <Pressable
              disabled={busy}
              onPress={() => run(step === "email" ? send : save)}
              style={({ pressed }) => [
                s.btn,
                (pressed || busy) && { opacity: 0.75 },
              ]}
            >
              {busy ? (
                <ActivityIndicator color={Brand.aubergine} />
              ) : (
                <Text style={s.btnText}>
                  {step === "email" ? "Send code" : "Save password"}
                </Text>
              )}
            </Pressable>

            <Pressable
              disabled={busy}
              onPress={cancel}
              style={({ pressed }) => [
                s.cancelBtn,
                (pressed || busy) && { opacity: 0.75 },
              ]}
            >
              <Text style={s.link}>Cancel</Text>
            </Pressable>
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
  cancelBtn: {
    alignItems: "center",
    paddingVertical: 6,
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
});
