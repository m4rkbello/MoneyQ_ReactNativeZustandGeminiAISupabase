import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import {
  Animated,
  Pressable,
  Text,
  Vibration,
  View,
  useWindowDimensions,
} from "react-native";

import { Brand, a } from "@/constants/brand";

const LEN = 6;
export type PinResult = { error?: string } | void;

type Props = {
  onComplete: (pin: string) => Promise<PinResult> | PinResult;
  message?: string; // sticky message (e.g. lockout countdown)
  disabled?: boolean;
  onBiometric?: () => void;
  biometricIcon?: keyof typeof Ionicons.glyphMap;
};

export default function PinPad({
  onComplete,
  message,
  disabled,
  onBiometric,
  biometricIcon = "finger-print",
}: Props) {
  const { width, height } = useWindowDimensions();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  // keys scale with the screen: small phones, tall phones, tablets, landscape
  const avail = Math.min(width, 420) - 56;
  const key = Math.round(
    Math.max(54, Math.min(82, avail / 3 - 14, (height - 400) / 4 - 14)),
  );

  const fail = (msg: string) => {
    setError(msg);
    Vibration.vibrate(120);
    Animated.sequence(
      [-10, 10, -8, 8, -4, 0].map((v) =>
        Animated.timing(shake, { toValue: v, duration: 50, useNativeDriver: true }),
      ),
    ).start();
  };

  const press = async (d: string) => {
    if (disabled || busy || pin.length >= LEN) return;
    const next = pin + d;
    setError("");
    setPin(next);
    if (next.length < LEN) return;
    setBusy(true);
    try {
      const r = await onComplete(next);
      if (r && r.error) fail(r.error);
    } finally {
      setPin("");
      setBusy(false);
    }
  };

  const del = () => !disabled && !busy && setPin((p) => p.slice(0, -1));

  const Key = ({ children, onPress, ghost }: any) => (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        width: key,
        height: key,
        borderRadius: key / 2,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: ghost ? "transparent" : a(Brand.sage, pressed ? 0.28 : 0.1),
        borderWidth: ghost ? 0 : 1,
        borderColor: a(Brand.sage, 0.28),
        opacity: disabled ? 0.45 : 1,
      })}
    >
      {children}
    </Pressable>
  );

  const digit = (d: string) => (
    <Key key={d} onPress={() => press(d)}>
      <Text style={{ color: "#EAF3EC", fontSize: key * 0.4, fontWeight: "600" }}>{d}</Text>
    </Key>
  );

  const msg = error || message;

  return (
    <View style={{ alignItems: "center", gap: 22 }}>
      <Animated.View
        style={{ flexDirection: "row", gap: 16, transform: [{ translateX: shake }] }}
        accessibilityLabel={`${pin.length} of ${LEN} digits entered`}
      >
        {Array.from({ length: LEN }, (_, i) => (
          <View
            key={i}
            style={{
              width: 15,
              height: 15,
              borderRadius: 8,
              borderWidth: 1.5,
              borderColor: Brand.sage,
              backgroundColor: i < pin.length ? Brand.sage : "transparent",
            }}
          />
        ))}
      </Animated.View>

      <View style={{ minHeight: 34, justifyContent: "center", paddingHorizontal: 8 }}>
        {!!msg && (
          <Text
            style={{
              color: a(Brand.sage, 0.95),
              fontSize: 13,
              textAlign: "center",
              fontWeight: "600",
            }}
          >
            {msg}
          </Text>
        )}
      </View>

      <View style={{ gap: 14 }}>
        {[["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"]].map((row) => (
          <View key={row[0]} style={{ flexDirection: "row", gap: 18 }}>
            {row.map(digit)}
          </View>
        ))}
        <View style={{ flexDirection: "row", gap: 18 }}>
          <Key ghost onPress={onBiometric}>
            {onBiometric && <Ionicons name={biometricIcon} size={key * 0.46} color={Brand.sage} />}
          </Key>
          {digit("0")}
          <Key ghost onPress={pin ? del : undefined}>
            {!!pin && <Ionicons name="backspace-outline" size={key * 0.42} color={Brand.sage} />}
          </Key>
        </View>
      </View>
    </View>
  );
}
