import { useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import { colors, useResponsive } from "../lib/theme";
import { Btn } from "./ui";

/** Small popup asking for an amount (used for goal contributions and debt payments). */
export default function QuickAmount({
  visible,
  title,
  onSubmit,
  onClose,
}: {
  visible: boolean;
  title: string;
  onSubmit: (amount: number) => void;
  onClose: () => void;
}) {
  const { s } = useResponsive();
  const [v, setV] = useState("");
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "#000a",
          justifyContent: "center",
          padding: 24,
        }}
      >
        <Pressable
          style={{
            backgroundColor: colors.card,
            borderRadius: 16,
            padding: 18,
            width: "100%",
            maxWidth: 420,
            alignSelf: "center",
          }}
        >
          <Text
            style={{
              color: colors.text,
              fontSize: s(16),
              fontWeight: "700",
              marginBottom: 12,
            }}
          >
            {title}
          </Text>
          <TextInput
            value={v}
            onChangeText={setV}
            keyboardType="decimal-pad"
            placeholder="Amount"
            autoFocus
            placeholderTextColor={colors.sub}
            style={{
              backgroundColor: colors.raised,
              color: colors.text,
              borderRadius: 10,
              padding: 12,
              fontSize: s(16),
            }}
          />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 14,
            }}
          >
            <Btn label="Cancel" kind="ghost" onPress={onClose} />
            <Btn
              label="Save"
              onPress={() => {
                const n = Number(v);
                if (n > 0) {
                  onSubmit(n);
                  setV("");
                }
              }}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
