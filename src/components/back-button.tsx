import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable } from "react-native";

export function BackButton({ color }: { color?: string }) {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      hitSlop={8}
      style={{ marginLeft: 16 }}
    >
      <Ionicons name="arrow-back" size={24} color={color} />
    </Pressable>
  );
}
