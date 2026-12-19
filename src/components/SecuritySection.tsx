import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";

import { Glass } from "@/components/ui";
import { Brand, a } from "@/constants/brand";
import { biometricInfo, promptBiometric } from "@/lib/security";
import { useSecurity } from "@/stores/security";

const AUTO = [
  { label: "Instantly", sec: 0 },
  { label: "30 sec", sec: 30 },
  { label: "1 min", sec: 60 },
  { label: "5 min", sec: 300 },
];

function Row({ icon, title, sub, right, onPress }: any) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 }}
    >
      <Ionicons name={icon} size={22} color={Brand.sage} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: "#EAF3EC", fontSize: 15, fontWeight: "600" }}>{title}</Text>
        {!!sub && <Text style={{ color: a(Brand.sage, 0.8), fontSize: 12 }}>{sub}</Text>}
      </View>
      {right}
    </Pressable>
  );
}

export default function SecuritySection() {
  const { biometric, autoLockSec, setBiometric, setAutoLock, lock } = useSecurity();
  const [bio, setBio] = useState({ available: false, label: "Fingerprint" });
  useEffect(() => {
    biometricInfo().then(setBio);
  }, []);

  const toggleBio = async (on: boolean) => {
    if (on && !(await promptBiometric(`Enable ${bio.label.toLowerCase()}`))) return;
    await setBiometric(on);
  };

  return (
    <Glass style={{ marginTop: 22 }} contentStyle={{ gap: 12 }}>
      <Text style={{ color: "#EAF3EC", fontSize: 17, fontWeight: "800" }}>Security</Text>

      <Row
        icon="key-outline"
        title="Change MPIN"
        sub="6-digit PIN"
        onPress={() => router.push("/change-pin")}
        right={<Ionicons name="chevron-forward" size={18} color={Brand.sage} />}
      />

      <Row
        icon="finger-print"
        title={bio.label}
        sub={bio.available ? "Unlock without typing your PIN" : "Not set up on this device"}
        right={
          <Switch
            value={biometric && bio.available}
            disabled={!bio.available}
            onValueChange={toggleBio}
            trackColor={{ false: a(Brand.sage, 0.2), true: Brand.sage }}
            thumbColor={Brand.aubergine}
          />
        }
      />

      <View style={{ gap: 8 }}>
        <Row icon="timer-outline" title="Auto-lock" sub="Lock after leaving the app for" />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {AUTO.map((o) => {
            const on = autoLockSec === o.sec;
            return (
              <Pressable
                key={o.sec}
                onPress={() => setAutoLock(o.sec)}
                style={{
                  paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1,
                  borderColor: a(Brand.sage, on ? 0.9 : 0.3),
                  backgroundColor: on ? Brand.sage : a(Brand.sage, 0.1),
                }}
              >
                <Text style={{ color: on ? Brand.aubergine : Brand.sage, fontWeight: on ? "700" : "500" }}>
                  {o.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Row
        icon="lock-closed-outline"
        title="Lock now"
        onPress={() => lock()}
      />
    </Glass>
  );
}
