import { registry, type EntityKey } from "@/services/registry";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const READ_ONLY = new Set(["id", "user_id", "created_at", "updated_at"]);

export default function Detail() {
  const { entity, id } = useLocalSearchParams<{
    entity: EntityKey;
    id: string;
  }>();
  const router = useRouter();
  const service: any = registry[entity as EntityKey];

  const [row, setRow] = useState<Record<string, any> | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/");

  useEffect(() => {
    if (!service) return;
    service
      .get(String(id))
      .then(setRow)
      .catch((e: any) => setError(e.message));
  }, [entity, id]);

  const startEdit = () => {
    const d: Record<string, string> = {};
    Object.entries(row ?? {}).forEach(([k, v]) => {
      if (
        !READ_ONLY.has(k) &&
        k !== service.pk &&
        (typeof v === "string" || typeof v === "number")
      )
        d[k] = String(v ?? "");
    });
    setDraft(d);
    setEditing(true);
  };

  // Back / Cancel just discard the draft. Nothing is saved.
  const cancelEdit = () => {
    setDraft({});
    setEditing(false);
  };

  const save = async () => {
    if (!row) return;
    const patch: Record<string, any> = {};
    for (const [k, v] of Object.entries(draft)) {
      const old = row[k];
      if (String(old ?? "") === v) continue; // unchanged
      patch[k] = typeof old === "number" ? Number(v) : v;
    }
    if (!Object.keys(patch).length) return cancelEdit();
    setSaving(true);
    try {
      setRow(await service.update(String(id), patch));
      setEditing(false);
    } catch (e: any) {
      Alert.alert("Could not save", e.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () =>
    Alert.alert("Delete", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await service.remove(String(id));
            goBack();
          } catch (e: any) {
            Alert.alert("Error", e.message);
          }
        },
      },
    ]);

  const header = (
    <Stack.Screen
      options={{
        headerShown: true,
        title: String(entity).replace(/_/g, " "),
        headerStyle: { backgroundColor: "#0f172a" },
        headerTintColor: "#fff",
        headerLeft: () => (
          <Pressable onPress={goBack} hitSlop={12} style={{ paddingRight: 16 }}>
            <Text style={{ color: "#fff", fontSize: 16 }}>‹ Back</Text>
          </Pressable>
        ),
      }}
    />
  );

  if (!service)
    return (
      <>
        {header}
        <Text style={s.error}>Unknown screen: {String(entity)}</Text>
      </>
    );
  if (error)
    return (
      <>
        {header}
        <Text style={s.error}>{error}</Text>
      </>
    );
  if (!row)
    return (
      <>
        {header}
        <Text style={s.loading}>Loading...</Text>
      </>
    );

  return (
    <View style={s.wrap}>
      {header}
      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {Object.entries(row)
          .filter(([k, v]) => v !== null && k !== "user_id")
          .map(([k, v]) => {
            const editable = editing && k in draft;
            return (
              <View key={k} style={s.item}>
                <Text style={s.key}>{k.replace(/_/g, " ")}</Text>
                {editable ? (
                  <TextInput
                    style={s.input}
                    value={draft[k]}
                    onChangeText={(t) => setDraft((d) => ({ ...d, [k]: t }))}
                    keyboardType={
                      typeof v === "number" ? "decimal-pad" : "default"
                    }
                    placeholderTextColor="#64748b"
                  />
                ) : (
                  <Text style={s.val}>
                    {typeof v === "object" ? JSON.stringify(v) : String(v)}
                  </Text>
                )}
              </View>
            );
          })}

        {editing ? (
          <View style={s.btnRow}>
            <Pressable style={[s.btn, s.grey]} onPress={cancelEdit}>
              <Text style={s.btnText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[s.btn, s.green, saving && { opacity: 0.5 }]}
              onPress={save}
              disabled={saving}
            >
              <Text style={s.btnText}>{saving ? "Saving..." : "Save"}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={s.btnRow}>
            <Pressable style={[s.btn, s.blue]} onPress={startEdit}>
              <Text style={s.btnText}>Edit</Text>
            </Pressable>
            <Pressable style={[s.btn, s.red]} onPress={confirmDelete}>
              <Text style={s.btnText}>Delete</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#0f172a" },
  item: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  key: { color: "#94a3b8", fontSize: 12, textTransform: "capitalize" },
  val: { color: "#fff", fontSize: 16, marginTop: 2 },
  input: {
    color: "#fff",
    fontSize: 16,
    marginTop: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#38bdf8",
    paddingVertical: 4,
  },
  btnRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  btn: { flex: 1, padding: 14, borderRadius: 10, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  blue: { backgroundColor: "#2563eb" },
  red: { backgroundColor: "#ef4444" },
  green: { backgroundColor: "#22c55e" },
  grey: { backgroundColor: "#475569" },
  error: { color: "#f87171", padding: 16 },
  loading: { color: "#94a3b8", padding: 16 },
});
