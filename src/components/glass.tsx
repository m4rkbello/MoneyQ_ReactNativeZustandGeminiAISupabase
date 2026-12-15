import { BlurView } from "expo-blur";
import type { ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { Brand, a } from "@/constants/brand";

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
