import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";

import { useBrand } from "@/hooks/use-brand";
import { supabase } from "@/lib/supabase";
import { resetAllStores } from "@/stores";
import { useAuth } from "@/stores/auth";

export default function RootLayout() {
  const c = useBrand();
  const session = useAuth((s) => s.session);
  const ready = useAuth((s) => s.ready);
  const recovering = useAuth((s) => s.recovering);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) =>
        useAuth.setState({ session: data.session, ready: true }),
      );
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      useAuth.setState({ session: s });
      if (event === "SIGNED_OUT") resetAllStores();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const loggedIn = !!session && !recovering;

  if (!ready)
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

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: c.background },
        }}
      >
        <Stack.Protected guard={loggedIn}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
        <Stack.Protected guard={!loggedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
