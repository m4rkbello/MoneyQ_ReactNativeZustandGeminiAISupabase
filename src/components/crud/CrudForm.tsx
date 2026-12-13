import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { Submit } from "@/components/auth/form";
import { contentWidth } from "@/constants/layout";
import { useBrand } from "@/hooks/use-brand";
import type { CrudModule, Values } from "@/modules/types";
import { useRefs } from "@/stores";
import { initialValues, rowToValues, valuesToPayload } from "@/utils/form";

function Chips({
  options,
  value,
  onChange,
}: {
  options: { id: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  const c = useBrand();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id || "none"}
            onPress={() => onChange(o.id)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 20,
              borderWidth: 1.5,
              borderColor: on ? c.focus : c.border,
              backgroundColor: on ? c.button : "transparent",
            }}
          >
            <Text
              style={{
                color: on ? c.buttonText : c.text,
                fontWeight: on ? "700" : "400",
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function CrudForm({ mod, id }: { mod: CrudModule; id: string }) {
  const c = useBrand();
  const editing = id !== "new";
  const store = mod.useStore;
  const refOptions = useRefs((s) => s.options);
  const loadRefs = useRefs((s) => s.load);

  const [values, setValues] = useState<Values>(() => initialValues(mod.fields));
  const [ready, setReady] = useState(!editing);
  const set = (key: string, v: unknown) =>
    setValues((p) => ({ ...p, [key]: v }));

  useEffect(() => {
    void loadRefs(mod.fields);
    if (!editing) return;
    store
      .getState()
      .getOne(id)
      .then((row) => setValues(rowToValues(mod.fields, row)))
      .catch((e: Error) =>
        Alert.alert("Could not load", e.message, [
          { text: "OK", onPress: () => router.back() },
        ]),
      )
      .finally(() => setReady(true));
  }, [id, mod, store, editing, loadRefs]);

  const save = async () => {
    const payload = valuesToPayload(mod.fields, values);
    const problem = mod.validate?.(payload);
    if (problem) throw new Error(problem);
    if (editing) await store.getState().update(id, payload);
    else await store.getState().create(payload);
    router.back();
  };

  const remove = () =>
    Alert.alert(
      `Delete ${mod.singular.toLowerCase()}?`,
      "This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            store
              .getState()
              .remove(id)
              .then(() => router.back())
              .catch((e: Error) => Alert.alert("Could not delete", e.message)),
        },
      ],
    );

  if (!ready)
    return <View style={{ flex: 1, backgroundColor: c.background }} />;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[{ padding: 16, gap: 18 }, contentWidth]}
        keyboardShouldPersistTaps="handled"
      >
        {mod.fields
          .filter((f) => !f.showIf || f.showIf(values))
          .map((f) => (
            <View key={f.key} style={{ gap: 6 }}>
              <Text style={{ color: c.text, fontWeight: "600" }}>
                {f.label}
                {f.required ? " *" : ""}
              </Text>

              {f.type === "select" && (
                <Chips
                  value={values[f.key]}
                  onChange={(v) => set(f.key, v)}
                  options={f.options.map((o) => ({
                    id: o.value,
                    label: o.label,
                  }))}
                />
              )}

              {f.type === "ref" && (
                <Chips
                  value={values[f.key] ?? ""}
                  onChange={(v) => set(f.key, v)}
                  options={[
                    ...(f.required ? [] : [{ id: "", label: "None" }]),
                    ...(refOptions[f.table] ?? []),
                  ]}
                />
              )}

              {f.type === "bool" && (
                <Switch
                  value={!!values[f.key]}
                  onValueChange={(v) => set(f.key, v)}
                  trackColor={{ true: c.button }}
                />
              )}

              {(f.type === "text" ||
                f.type === "multiline" ||
                f.type === "number" ||
                f.type === "date") && (
                <TextInput
                  value={String(values[f.key] ?? "")}
                  onChangeText={(t) => set(f.key, t)}
                  placeholder={
                    f.placeholder ??
                    (f.type === "date" ? "YYYY-MM-DD" : f.label)
                  }
                  placeholderTextColor={c.placeholder}
                  keyboardType={f.type === "number" ? "decimal-pad" : "default"}
                  autoCapitalize={
                    f.type === "text" || f.type === "multiline"
                      ? "sentences"
                      : "none"
                  }
                  multiline={f.type === "multiline"}
                  style={{
                    color: c.text,
                    backgroundColor: c.card,
                    borderColor: c.border,
                    borderWidth: 1.5,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    fontSize: 16,
                    minHeight: f.type === "multiline" ? 110 : undefined,
                    textAlignVertical:
                      f.type === "multiline" ? "top" : "center",
                  }}
                />
              )}
            </View>
          ))}

        <Submit
          label={editing ? "Save changes" : `Add ${mod.singular.toLowerCase()}`}
          onPress={save}
        />

        {editing && mod.canDelete !== false && (
          <Pressable
            onPress={remove}
            style={{ alignItems: "center", padding: 12 }}
          >
            <Text style={{ color: c.error, fontWeight: "600" }}>
              Delete {mod.singular.toLowerCase()}
            </Text>
          </Pressable>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
