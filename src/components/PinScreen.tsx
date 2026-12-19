import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Background, Glass } from "@/components/ui";
import { Brand, a } from "@/constants/brand";

/** Shared glass frame for setup / lock / change-PIN screens. */
export default function PinScreen({
  title,
  subtitle,
  icon = "lock-closed",
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: Brand.aubergine }}>
      <Background />
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
          paddingTop: 20 + insets.top,
          paddingBottom: 20 + insets.bottom,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <Glass
          style={{ width: "100%", maxWidth: 420, borderRadius: 28 }}
          contentStyle={{ padding: 24, gap: 18, alignItems: "center" }}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: a(Brand.sage, 0.14),
              borderWidth: 1,
              borderColor: a(Brand.sage, 0.4),
            }}
          >
            <Ionicons name={icon} size={28} color={Brand.sage} />
          </View>
          <View style={{ alignItems: "center", gap: 4 }}>
            <Text style={{ color: "#EAF3EC", fontSize: 22, fontWeight: "800", textAlign: "center" }}>
              {title}
            </Text>
            {!!subtitle && (
              <Text style={{ color: a(Brand.sage, 0.85), fontSize: 14, textAlign: "center", lineHeight: 20 }}>
                {subtitle}
              </Text>
            )}
          </View>
          {children}
          {footer}
        </Glass>
      </ScrollView>
    </View>
  );
}
