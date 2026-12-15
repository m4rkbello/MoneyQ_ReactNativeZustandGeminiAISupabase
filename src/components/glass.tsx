import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ReactNode } from "react";
import {
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
    type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Brand, a } from "@/constants/brand";
import { contentWidth } from "@/constants/layout";

const Blob = ({ style }: { style: ViewStyle }) => (
  <LinearGradient
    colors={[a(Brand.sage, 0.45), a(Brand.sage, 0)]}
    style={[{ position: "absolute", borderRadius: 999 }, style]}
  />
);

export function Background() {
  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: Brand.aubergine }]}
      pointerEvents="none"
    >
      <LinearGradient
        colors={[Brand.aubergine, a(Brand.sage, 0.28), Brand.aubergine]}
        locations={[0, 0.6, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Blob style={{ width: 320, height: 320, top: -90, right: -110 }} />
      <Blob style={{ width: 380, height: 380, bottom: -140, left: -150 }} />
    </View>
  );
}

export function Glass({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  const base: ViewStyle = {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: a(Brand.sage, 0.28),
  };
  const body = (
    <>
      <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
      <View
        style={{ backgroundColor: a(Brand.sage, 0.1), padding: 16, gap: 10 }}
      >
        {children}
      </View>
    </>
  );
  return onPress ? (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [base, style, { opacity: pressed ? 0.8 : 1 }]}
    >
      {body}
    </Pressable>
  ) : (
    <View style={[base, style]}>{body}</View>
  );
}

export function Page({
  title,
  subtitle,
  children,
  onRefresh,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onRefresh?: () => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <ScrollView
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            tintColor={Brand.sage}
            onRefresh={async () => {
              setRefreshing(true);
              await onRefresh();
              setRefreshing(false);
            }}
          />
        ) : undefined
      }
      contentContainerStyle={[
        {
          paddingTop: insets.top + 12,
          paddingHorizontal: 16,
          paddingBottom: 120,
          gap: 14,
        },
        contentWidth,
      ]}
    >
      <View>
        <Text style={{ color: Brand.sage, fontSize: 28, fontWeight: "800" }}>
          {title}
        </Text>
        {!!subtitle && (
          <Text style={{ color: a(Brand.sage, 0.7), marginTop: 2 }}>
            {subtitle}
          </Text>
        )}
      </View>
      {children}
    </ScrollView>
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
        borderColor: active ? Brand.sage : a(Brand.sage, 0.3),
        backgroundColor: active ? Brand.sage : a(Brand.sage, 0.08),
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

export const Title = ({ children }: { children: string }) => (
  <Text style={{ color: Brand.sage, fontSize: 16, fontWeight: "700" }}>
    {children}
  </Text>
);

export const Muted = ({ children }: { children: ReactNode }) => (
  <Text style={{ color: a(Brand.sage, 0.7) }}>{children}</Text>
);

export function Bar({ pct }: { pct: number }) {
  return (
    <View
      style={{
        height: 8,
        borderRadius: 4,
        backgroundColor: a(Brand.sage, 0.15),
      }}
    >
      <View
        style={{
          height: 8,
          borderRadius: 4,
          width: `${Math.min(Math.max(pct || 0, 0), 1) * 100}%`,
          backgroundColor: Brand.sage,
        }}
      />
    </View>
  );
}

export function Line({
  left,
  right,
  danger,
}: {
  left: string;
  right: string;
  danger?: boolean;
}) {
  return (
    <View
      style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}
    >
      <Text style={{ color: Brand.sage, flexShrink: 1 }} numberOfLines={1}>
        {left}
      </Text>
      <Text
        style={{ color: danger ? "#FF8A80" : Brand.sage, fontWeight: "600" }}
      >
        {right}
      </Text>
    </View>
  );
}
