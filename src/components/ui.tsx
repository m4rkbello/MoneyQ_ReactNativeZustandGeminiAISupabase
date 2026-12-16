import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Brand, a } from "@/constants/brand";
import { contentWidth } from "@/constants/layout";

function Glow({ size, style }: { size: number; style: ViewStyle }) {
  return (
    <View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      {[1, 0.75, 0.5, 0.28].map((k) => (
        <View
          key={k}
          style={{
            position: "absolute",
            width: size * k,
            height: size * k,
            borderRadius: size,
            backgroundColor: a(Brand.sage, 0.05),
          }}
        />
      ))}
    </View>
  );
}

export function Background() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={["#170A1F", Brand.aubergine, "#46285A"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Glow size={420} style={{ top: -120, right: -140 }} />
      <Glow size={380} style={{ bottom: -140, left: -150 }} />
    </View>
  );
}

export function Glass({
  children,
  style,
  contentStyle,
  blur = true,
  onPress,
  tint,
}: {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  blur?: boolean;
  onPress?: () => void;
  tint?: string; // optional extra color wash, e.g. Brand.aubergine
}) {
  const body = (
    <View
      style={[
        {
          borderRadius: 20,
          overflow: "hidden",
          borderWidth: 1,
          borderColor: a(Brand.sage, 0.28),
        },
        style,
      ]}
    >
      {blur && (
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: a(Brand.sage, 0.1) },
        ]}
      />
      {!!tint && (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: a(tint, 0.15) }]}
        />
      )}
      <View style={[{ padding: 16, gap: 10 }, contentStyle]}>{children}</View>
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) =>
        pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] }
      }
    >
      {body}
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: a(Brand.sage, active ? 0.9 : 0.3),
        backgroundColor: active ? Brand.sage : a(Brand.sage, 0.1),
      }}
    >
      <Text
        style={{
          color: active ? Brand.aubergine : Brand.sage,
          fontWeight: active ? "700" : "500",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  back,
}: {
  title: string;
  subtitle?: string;
  back?: boolean; // show a back arrow on the left
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        {
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 6,
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        },
        contentWidth,
      ]}
    >
      {back && (
        <Pressable
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
          hitSlop={10}
        >
          <Ionicons name="arrow-back" size={26} color="#EAF3EC" />
        </Pressable>
      )}
      <View style={{ flex: 1 }}>
        {!!subtitle && (
          <Text style={{ color: a(Brand.sage, 0.85), fontSize: 13 }}>
            {subtitle}
          </Text>
        )}
        <Text style={{ color: "#EAF3EC", fontSize: 28, fontWeight: "800" }}>
          {title}
        </Text>
      </View>
    </View>
  );
}
