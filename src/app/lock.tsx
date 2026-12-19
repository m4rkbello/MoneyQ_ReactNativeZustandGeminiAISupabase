import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, Text } from "react-native";

import PinPad, { type PinResult } from "@/components/PinPad";
import PinScreen from "@/components/PinScreen";
import { Brand } from "@/constants/brand";
import { googleSignOut } from "@/lib/google";
import { biometricInfo, fmtWait, getLockoutMs, promptBiometric, verifyPin } from "@/lib/security";
import { supabase } from "@/lib/supabase";
import { firstName } from "@/lib/user";
import { useAuth } from "@/stores/auth";
import { useSecurity } from "@/stores/security";

export default function Lock() {
  const user = useAuth((s) => s.session?.user);
  const { uid, biometric, unlock, wipe } = useSecurity();
  const [waitMs, setWaitMs] = useState(0);
  const [bio, setBio] = useState({ available: false, label: "Fingerprint" });
  const asked = useRef(false);

  const tryBio = useCallback(async () => {
    if (await promptBiometric()) unlock();
  }, [unlock]);

  useEffect(() => {
    biometricInfo().then(setBio);
    if (uid) getLockoutMs(uid).then(setWaitMs);
  }, [uid]);

  // auto-prompt once on open
  useEffect(() => {
    if (biometric && bio.available && waitMs === 0 && !asked.current) {
      asked.current = true;
      tryBio();
    }
  }, [biometric, bio.available, waitMs, tryBio]);

  // lockout countdown
  useEffect(() => {
    if (waitMs <= 0) return;
    const t = setInterval(() => setWaitMs((w) => Math.max(0, w - 1000)), 1000);
    return () => clearInterval(t);
  }, [waitMs > 0]);

  const signOutAndWipe = async () => {
    await wipe();
    await googleSignOut();
    await supabase.auth.signOut();
  };

  const onComplete = async (pin: string): Promise<PinResult> => {
    if (!uid) return;
    const r = await verifyPin(uid, pin);
    if (r.ok) return void unlock();
    if (r.wipe) {
      await signOutAndWipe();
      return;
    }
    if (r.waitMs) {
      setWaitMs(r.waitMs);
      return { error: "Too many wrong attempts." };
    }
    return { error: `Wrong PIN. ${r.remaining} ${r.remaining === 1 ? "try" : "tries"} left before a timeout.` };
  };

  const forgot = () =>
    Alert.alert(
      "Forgot your PIN?",
      "We'll sign you out of this device. Sign in with Google again and you can create a new PIN. Your data stays safe in your account.",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Sign out", style: "destructive", onPress: signOutAndWipe },
      ],
    );

  return (
    <PinScreen
      title={`Welcome back, ${firstName(user)}`}
      subtitle="Enter your 6-digit MPIN"
      footer={
        <Pressable onPress={forgot} hitSlop={10} style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
          <Ionicons name="help-circle-outline" size={16} color={Brand.sage} />
          <Text style={{ color: Brand.sage, fontWeight: "600", fontSize: 14 }}>Forgot PIN?</Text>
        </Pressable>
      }
    >
      <PinPad
        onComplete={onComplete}
        disabled={waitMs > 0}
        message={waitMs > 0 ? `Locked. Try again in ${fmtWait(waitMs)}.` : undefined}
        onBiometric={biometric && bio.available ? tryBio : undefined}
        biometricIcon={bio.label === "Face unlock" ? "scan-outline" : "finger-print"}
      />
    </PinScreen>
  );
}
