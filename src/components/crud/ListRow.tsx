import { Pressable, Text, View } from "react-native";

import { Glass } from "@/components/glass";
import { useBrand } from "@/hooks/use-brand";

type Tone = "positive" | "negative" | "neutral";

export function ListRow({
  title,
  subtitle,
  right,
  onPress,
  onLongPress,
}: {
  title: string;
  subtitle?: string;
  right?: { text: string; tone?: Tone } | null;
  onPress?: () => void;
  onLongPress?: () => void;
}) {
  const c = useBrand();
  const toneColor = (t?: Tone) =>
    t === "positive" ? c.link : t === "negative" ? c.error : c.text;
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
    >
      <Glass
        blur={false}
        style={{ borderRadius: 16 }}
        contentStyle={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 14,
        }}
      >
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={{ color: c.text, fontSize: 16, fontWeight: "600" }}
          >
            {title}
          </Text>
          {!!subtitle && (
            <Text
              numberOfLines={1}
              style={{ color: c.placeholder, marginTop: 2 }}
            >
              {subtitle}
            </Text>
          )}
        </View>
        {!!right && (
          <Text style={{ color: toneColor(right.tone), fontWeight: "700" }}>
            {right.text}
          </Text>
        )}
      </Glass>
    </Pressable>
  );
}
