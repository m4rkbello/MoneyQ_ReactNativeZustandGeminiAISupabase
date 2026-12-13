import { Link } from "expo-router";
import { useState } from "react";

import { Field, Screen, Submit } from "@/components/auth/form";
import { ThemedText } from "@/components/themed-text";
import { signInWithGoogle } from "@/lib/google";
import { supabase } from "@/lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return (
    <Screen title="Log in">
      <Field
        placeholder="Email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <Submit
        label="Log in"
        onPress={async () => {
          const { error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
          if (error) throw error;
        }}
      />
      <Submit outline label="Continue with Google" onPress={signInWithGoogle} />
      <Link href="/register">
        <ThemedText type="linkPrimary">Create an account</ThemedText>
      </Link>
      <Link href="/forgot-password">
        <ThemedText type="linkPrimary">Forgot password?</ThemedText>
      </Link>
    </Screen>
  );
}
