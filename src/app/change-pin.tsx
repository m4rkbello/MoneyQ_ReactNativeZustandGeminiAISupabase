import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text } from "react-native";

import PinPad, { type PinResult } from "@/components/PinPad";
import PinScreen from "@/components/PinScreen";
import { Brand } from "@/constants/brand";
import { isWeakPin, verifyPin } from "@/lib/security";
import { useSecurity } from "@/stores/security";

type Step = "current" | "new" | "confirm";

export default function ChangePin() {
  const { uid, changePin } = useSecurity();
  const [step, setStep] = useState<Step>("current");
  const [next, setNext] = useState("");

  const onCurrent = async (pin: string): Promise<PinResult> => {
    const r = await verifyPin(uid!, pin);
    if (r.ok) return void setStep("new");
    if (r.waitMs) return { error: "Too many attempts. Try again later." };
    return { error: "Wrong PIN." };
  };
  const onNew = async (pin: string): Promise<PinResult> => {
    if (isWeakPin(pin)) return { error: "Too easy to guess. Try another." };
    setNext(pin);
    setStep("confirm");
  };
  const onConfirm = async (pin: string): Promise<PinResult> => {
    if (pin !== next) {
      setStep("new");
      return { error: "PINs didn't match. Try again." };
    }
    await changePin(pin);
    Alert.alert("PIN changed", "Your new MPIN is active.");
    router.back();
  };

  const T = {
    current: ["Enter current PIN", "Verify it's you first.", onCurrent],
    new: ["Choose a new PIN", "6 digits you can remember.", onNew],
    confirm: ["Confirm new PIN", "Enter it once more.", onConfirm],
  }[step] as [string, string, (p: string) => Promise<PinResult>];

  return (
    <PinScreen
      icon="key"
      title={T[0]}
      subtitle={T[1]}
      footer={
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={{ color: Brand.sage, fontWeight: "600" }}>Cancel</Text>
        </Pressable>
      }
    >
      <PinPad key={step} onComplete={T[2]} />
    </PinScreen>
  );
}
