import { Ionicons } from "@expo/vector-icons";
import { useHeaderHeight } from "@react-navigation/elements";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase";
import { colors, useResponsive } from "../../lib/theme";
import { confirmDelete, notify } from "../../lib/util";

type Msg = { id: string; role: "user" | "assistant"; content: string };

export default function Chat() {
  const { s, contentMax } = useResponsive();
  const headerH = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("chat_messages")
      .select("*")
      .order("created_at")
      .limit(200);
    setMsgs((data as Msg[]) ?? []);
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const send = async () => {
    const content = text.trim();
    if (!content || busy) return;
    setText("");
    setBusy(true);
    const u = await supabase
      .from("chat_messages")
      .insert({ role: "user", content })
      .select()
      .single();
    if (u.error) {
      setBusy(false);
      return notify("Could not send", u.error.message);
    }
    setMsgs((m) => [...m, u.data as Msg]);
    // Expects a Supabase Edge Function named "chat" that returns { reply: string }.
    const { data, error } = await supabase.functions.invoke("chat", {
      body: {
        message: content,
        history: msgs
          .slice(-10)
          .map(({ role, content }) => ({ role, content })),
      },
    });
    const reply = error
      ? 'The assistant is not available right now. Deploy the "chat" edge function to enable replies.'
      : (data?.reply ?? "…");
    const a = await supabase
      .from("chat_messages")
      .insert({ role: "assistant", content: reply })
      .select()
      .single();
    if (a.data) setMsgs((m) => [...m, a.data as Msg]);
    setBusy(false);
  };

  const clear = async () => {
    if (!(await confirmDelete("Delete the whole conversation?"))) return;
    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .in(
        "id",
        msgs.map((m) => m.id),
      );
    if (error) notify("Could not clear", error.message);
    else setMsgs([]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={headerH}
    >
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: contentMax,
          alignSelf: "center",
        }}
      >
        <FlatList
          ref={list}
          data={msgs}
          keyExtractor={(m) => m.id}
          onContentSizeChange={() =>
            list.current?.scrollToEnd({ animated: true })
          }
          contentContainerStyle={{ padding: s(14), gap: 8 }}
          ListEmptyComponent={
            <Text
              style={{ color: colors.sub, textAlign: "center", marginTop: 40 }}
            >
              Ask about your spending, budgets or goals.
            </Text>
          }
          ListHeaderComponent={
            msgs.length ? (
              <Pressable onPress={clear} style={{ alignSelf: "flex-end" }}>
                <Text style={{ color: colors.sub, fontSize: s(12) }}>
                  Clear chat
                </Text>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <View
              style={{
                alignSelf: item.role === "user" ? "flex-end" : "flex-start",
                maxWidth: "85%",
                padding: s(12),
                borderRadius: 16,
                backgroundColor:
                  item.role === "user" ? colors.primary : colors.card,
              }}
            >
              <Text
                style={{
                  color: colors.text,
                  fontSize: s(15),
                  lineHeight: s(21),
                }}
              >
                {item.content}
              </Text>
            </View>
          )}
        />
        {busy && (
          <ActivityIndicator
            color={colors.primary}
            style={{ marginBottom: 6 }}
          />
        )}
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-end",
            padding: s(10),
            paddingBottom: s(10) + insets.bottom,
            gap: 8,
          }}
        >
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Message"
            placeholderTextColor={colors.sub}
            multiline
            style={{
              flex: 1,
              maxHeight: 120,
              backgroundColor: colors.card,
              color: colors.text,
              borderRadius: 18,
              paddingHorizontal: 14,
              paddingVertical: 10,
              fontSize: s(15),
            }}
          />
          <Pressable
            onPress={send}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="send" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
