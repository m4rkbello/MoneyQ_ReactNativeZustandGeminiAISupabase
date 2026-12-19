import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import { useAppLock } from "@/hooks/use-app-lock";
import { useBrand } from "@/hooks/use-brand";
import { supabase } from "@/lib/supabase";
import { resetAllStores } from "@/stores";
import { useAuth } from "@/stores/auth";
import { useSecurity } from "@/stores/security";

export default function RootLayout() {
  const c = useBrand();
  const session = useAuth((s) => s.session);
  const ready = useAuth((s) => s.ready);
  const recovering = useAuth((s) => s.recovering);
  const sec = useSecurity();
  const uid = session?.user.id;

  useAppLock();

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) =>
        useAuth.setState({ session: data.session, ready: true }),
      );
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      useAuth.setState({ session: s });
      if (event === "SIGNED_OUT") {
        resetAllStores();
        useSecurity.getState().wipe(); // signing out removes this device's PIN
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // load this user's PIN state whenever the signed-in user changes
  useEffect(() => {
    if (uid) useSecurity.getState().load(uid);
    else useSecurity.getState().reset();
  }, [uid]);

  const loggedIn = !!session && !recovering;
  const secReady = !loggedIn || sec.uid === uid;

  if (!ready || !secReady)
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: c.background,
        }}
      >
        <ActivityIndicator color={c.text} />
      </View>
    );

  const needsSetup = loggedIn && !sec.hasPin;
  const isLocked = loggedIn && sec.hasPin && sec.locked;
  const unlocked = loggedIn && sec.hasPin && !sec.locked;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.background },
        }}
      >
        <Stack.Protected guard={!loggedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={needsSetup}>
          <Stack.Screen name="setup-pin" />
        </Stack.Protected>
        <Stack.Protected guard={isLocked}>
          <Stack.Screen name="lock" options={{ animation: "fade" }} />
        </Stack.Protected>
        <Stack.Protected guard={unlocked}>
          <Stack.Screen name="(app)" />
          <Stack.Screen name="change-pin" options={{ presentation: "modal" }} />
          <Stack.Screen name="goal" />
          <Stack.Screen name="budget" />
          <Stack.Screen name="detail/[entity]/[id]" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
