import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import PinPad, { type PinResult } from "@/components/PinPad";
import PinScreen from "@/components/PinScreen";
import { Brand, a } from "@/constants/brand";
import { biometricInfo, isWeakPin, promptBiometric } from "@/lib/security";
import { useSecurity } from "@/stores/security";

type Step = "create" | "confirm" | "bio";

export default function SetupPin() {
  const complete = useSecurity((s) => s.completeSetup);
  const [step, setStep] = useState<Step>("create");
  const [first, setFirst] = useState("");
  const [bio, setBio] = useState({ available: false, label: "Fingerprint" });
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    biometricInfo().then(setBio);
  }, []);

  const onCreate = async (pin: string): Promise<PinResult> => {
    if (isWeakPin(pin)) return { error: "Too easy to guess. Avoid 123456 or repeated digits." };
    setFirst(pin);
    setStep("confirm");
  };

  const onConfirm = async (pin: string): Promise<PinResult> => {
    if (pin !== first) {
      setFirst("");
      setStep("create");
      setNote("PINs didn't match. Start again.");
      return;
    }
    if (bio.available) setStep("bio");
    else await finish(false);
  };

  const finish = async (useBio: boolean) => {
    setBusy(true);
    await complete(first, useBio);
    // root guard now routes to the app
  };

  const enableBio = async () => {
    const ok = await promptBiometric(`Enable ${bio.label.toLowerCase()} for MoneyQ`);
    if (ok) await finish(true);
    else setNote("Couldn't verify. You can enable it later in Settings.");
  };

  if (step === "bio")
    return (
      <PinScreen
        icon="finger-print"
        title={`Use ${bio.label.toLowerCase()}?`}
        subtitle="Unlock MoneyQ faster. Your 6-digit PIN always stays as the backup."
      >
        {busy ? (
          <ActivityIndicator color={Brand.sage} />
        ) : (
          <View style={{ width: "100%", gap: 10 }}>
            {!!note && <Text style={{ color: Brand.sage, textAlign: "center", fontSize: 13 }}>{note}</Text>}
            <Pressable
              onPress={enableBio}
              style={{ backgroundColor: Brand.sage, borderRadius: 14, padding: 14, alignItems: "center" }}
            >
              <Text style={{ color: Brand.aubergine, fontWeight: "800", fontSize: 16 }}>
                Enable {bio.label.toLowerCase()}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => finish(false)}
              style={{
                borderRadius: 14, padding: 14, alignItems: "center",
                borderWidth: 1, borderColor: a(Brand.sage, 0.5),
              }}
            >
              <Text style={{ color: Brand.sage, fontWeight: "700" }}>Maybe later</Text>
            </Pressable>
          </View>
        )}
      </PinScreen>
    );

  return (
    <PinScreen
      icon="shield-checkmark"
      title={step === "create" ? "Create your MPIN" : "Confirm your MPIN"}
      subtitle={
        step === "create"
          ? "Choose a 6-digit PIN to protect your money data on this device."
          : "Enter the same 6-digit PIN again."
      }
    >
      <PinPad
        key={step}
        onComplete={step === "create" ? onCreate : onConfirm}
        message={step === "create" ? note : undefined}
      />
    </PinScreen>
  );
}
