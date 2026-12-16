import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Opt } from "../lib/hooks";
import { supabase } from "../lib/supabase";
import { colors, useResponsive } from "../lib/theme";
import { confirmDelete, notify } from "../lib/util";
import { Btn, Chip } from "./ui";

type Row = Record<string, any>;

export type Field = {
  key: string;
  label: string;
  type: "text" | "multiline" | "number" | "date" | "select" | "switch";
  required?: boolean;
  options?: Opt[] | ((values: Row) => Opt[]);
  visibleIf?: (values: Row) => boolean;
  placeholder?: string;
};
export type Filter = { key: string; label: string; options: Opt[] };

export type CrudProps = {
  table: string;
  fields: Field[];
  renderTitle: (r: Row) => string;
  renderSub?: (r: Row) => string;
  renderRight?: (r: Row) => { text: string; color?: string } | null;
  renderExtra?: (r: Row) => React.ReactNode;
  rowActions?: (r: Row, reload: () => void) => React.ReactNode;
  afterLoad?: (rows: Row[]) => Promise<Row[]>;
  beforeSave?: (payload: Row) => Row;
  orderBy?: { column: string; ascending?: boolean };
  searchKeys?: string[];
  filters?: Filter[];
  defaults?: Row;
  readOnly?: boolean;
  addLabel?: string;
  header?: React.ReactNode;
};

const get = (r: Row, path: string) =>
  path
    .split(".")
    .reduce((a: any, k) => (Array.isArray(a) ? a[0]?.[k] : a?.[k]), r);

export default function CrudScreen(p: CrudProps) {
  const { s, cols, contentMax, isTablet } = useResponsive();
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState<Row>({});
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<Row | null>(null);

  const load = useCallback(async () => {
    let q: any = supabase.from(p.table).select("*").limit(500);
    if (p.orderBy)
      q = q.order(p.orderBy.column, {
        ascending: p.orderBy.ascending ?? false,
      });
    Object.entries(active).forEach(([k, v]) => {
      if (v) q = q.eq(k, v);
    });
    const { data, error } = await q;
    if (error) {
      notify("Could not load", error.message);
      setRows([]);
    } else setRows(p.afterLoad ? await p.afterLoad(data ?? []) : (data ?? []));
    setLoading(false);
    setRefreshing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.table, active]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const shown = useMemo(() => {
    const t = search.trim().toLowerCase();
    if (!t || !p.searchKeys) return rows;
    return rows.filter((r) =>
      p.searchKeys!.some((k) =>
        String(get(r, k) ?? "")
          .toLowerCase()
          .includes(t),
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, search]);

  const openNew = () => {
    setEditId(null);
    setForm({ ...(p.defaults ?? {}) });
    setOpen(true);
  };
  const openEdit = (r: Row) => {
    const f: Row = {};
    p.fields.forEach((fd) => {
      const v = r[fd.key];
      f[fd.key] = fd.type === "number" && v != null ? String(v) : v;
    });
    setEditId(r.id);
    setForm(f);
    setOpen(true);
  };

  const save = async () => {
    const payload: Row = {};
    for (const f of p.fields) {
      const vis = !f.visibleIf || f.visibleIf(form);
      let v = form[f.key];
      if (f.type === "switch") {
        payload[f.key] = !!v;
        continue;
      }
      if (!vis || v === "" || v === undefined) v = null;
      if (v !== null && f.type === "number") {
        v = Number(v);
        if (Number.isNaN(v))
          return notify("Invalid number", `${f.label} must be a number.`);
      }
      if (f.required && vis && v === null)
        return notify("Required", `${f.label} is required.`);
      payload[f.key] = v;
    }
    const final = p.beforeSave ? p.beforeSave(payload) : payload;
    setSaving(true);
    let error;
    if (editId)
      ({ error } = await supabase.from(p.table).update(final).eq("id", editId));
    else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      ({ error } = await supabase
        .from(p.table)
        .insert({ ...final, user_id: user?.id }));
    }
    setSaving(false);
    if (error) return notify("Could not save", error.message);
    setOpen(false);
    load();
  };

  const remove = async (r: Row) => {
    if (!(await confirmDelete())) return;
    const { error } = await supabase.from(p.table).delete().eq("id", r.id);
    if (error) return notify("Could not delete", error.message);
    load();
  };

  const input = {
    backgroundColor: colors.raised,
    color: colors.text,
    borderRadius: 10,
    padding: s(12),
    fontSize: s(15),
  } as const;

  const renderField = (f: Field) => {
    if (f.visibleIf && !f.visibleIf(form)) return null;
    const v = form[f.key];
    const set = (x: any) => setForm((o) => ({ ...o, [f.key]: x }));
    const opts =
      typeof f.options === "function" ? f.options(form) : (f.options ?? []);
    return (
      <View key={f.key} style={{ marginBottom: 14 }}>
        <Text style={{ color: colors.sub, fontSize: s(12), marginBottom: 6 }}>
          {f.label}
          {f.required ? " *" : ""}
        </Text>
        {f.type === "switch" ? (
          <Switch
            value={!!v}
            onValueChange={set}
            trackColor={{ true: colors.primary }}
          />
        ) : f.type === "select" ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {opts.length === 0 && (
              <Text style={{ color: colors.sub }}>
                Nothing to choose from yet.
              </Text>
            )}
            {opts.map((o) => (
              <Chip
                key={o.value}
                label={o.label}
                active={v === o.value}
                onPress={() =>
                  set(v === o.value && !f.required ? null : o.value)
                }
              />
            ))}
          </View>
        ) : (
          <TextInput
            value={v == null ? "" : String(v)}
            onChangeText={set}
            placeholder={f.type === "date" ? "YYYY-MM-DD" : f.placeholder}
            placeholderTextColor={colors.sub}
            keyboardType={f.type === "number" ? "decimal-pad" : "default"}
            multiline={f.type === "multiline"}
            autoCapitalize={f.type === "date" ? "none" : "sentences"}
            style={[
              input,
              f.type === "multiline" && {
                minHeight: 90,
                textAlignVertical: "top",
              },
            ]}
          />
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View
        style={{
          flex: 1,
          width: "100%",
          maxWidth: contentMax,
          alignSelf: "center",
        }}
      >
        <FlatList
          key={cols}
          data={shown}
          numColumns={cols}
          keyExtractor={(r) => r.id}
          columnWrapperStyle={cols > 1 ? { gap: 12 } : undefined}
          contentContainerStyle={{
            padding: s(14),
            paddingBottom: 110 + insets.bottom,
          }}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              tintColor={colors.text}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
            />
          }
          ListHeaderComponent={
            <View style={{ marginBottom: 6 }}>
              {p.header}
              {p.searchKeys && (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: colors.card,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    marginBottom: 10,
                  }}
                >
                  <Ionicons name="search" size={18} color={colors.sub} />
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search"
                    placeholderTextColor={colors.sub}
                    style={{
                      flex: 1,
                      color: colors.text,
                      padding: s(10),
                      fontSize: s(15),
                    }}
                  />
                  {!!search && (
                    <Pressable onPress={() => setSearch("")}>
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={colors.sub}
                      />
                    </Pressable>
                  )}
                </View>
              )}
              {p.filters?.map((f) => (
                <ScrollView
                  key={f.key}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginBottom: 2 }}
                >
                  <Chip
                    label={`All ${f.label}`}
                    active={!active[f.key]}
                    onPress={() => setActive((a) => ({ ...a, [f.key]: "" }))}
                  />
                  {f.options.map((o) => (
                    <Chip
                      key={o.value}
                      label={o.label}
                      active={active[f.key] === o.value}
                      onPress={() =>
                        setActive((a) => ({
                          ...a,
                          [f.key]: a[f.key] === o.value ? "" : o.value,
                        }))
                      }
                    />
                  ))}
                </ScrollView>
              ))}
              <Text
                style={{ color: colors.sub, fontSize: s(12), marginTop: 4 }}
              >
                {shown.length} result{shown.length === 1 ? "" : "s"}
              </Text>
            </View>
          }
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator
                color={colors.primary}
                style={{ marginTop: 40 }}
              />
            ) : (
              <Text
                style={{
                  color: colors.sub,
                  textAlign: "center",
                  marginTop: 40,
                }}
              >
                {p.readOnly
                  ? "Nothing here yet."
                  : `Nothing here yet. Tap + to ${p.addLabel ?? "add one"}.`}
              </Text>
            )
          }
          renderItem={({ item }) => {
            const right = p.renderRight?.(item);
            return (
              <Pressable
                onPress={() => (p.readOnly ? setDetail(item) : openEdit(item))}
                style={{
                  flex: 1,
                  backgroundColor: colors.card,
                  borderRadius: 14,
                  padding: s(14),
                  marginTop: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "flex-start" }}
                >
                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text
                      style={{
                        color: colors.text,
                        fontSize: s(15),
                        fontWeight: "600",
                      }}
                      numberOfLines={2}
                    >
                      {p.renderTitle(item)}
                    </Text>
                    {!!p.renderSub && (
                      <Text
                        style={{
                          color: colors.sub,
                          fontSize: s(12.5),
                          marginTop: 3,
                        }}
                        numberOfLines={2}
                      >
                        {p.renderSub(item)}
                      </Text>
                    )}
                  </View>
                  {right && (
                    <Text
                      style={{
                        color: right.color ?? colors.text,
                        fontSize: s(15),
                        fontWeight: "700",
                      }}
                    >
                      {right.text}
                    </Text>
                  )}
                </View>
                {p.renderExtra?.(item)}
                {(!p.readOnly || p.rowActions) && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      marginTop: 10,
                      gap: 10,
                    }}
                  >
                    {p.rowActions?.(item, load)}
                    <View style={{ flex: 1 }} />
                    {!p.readOnly && (
                      <>
                        <Pressable hitSlop={10} onPress={() => openEdit(item)}>
                          <Ionicons
                            name="create-outline"
                            size={20}
                            color={colors.sub}
                          />
                        </Pressable>
                        <Pressable hitSlop={10} onPress={() => remove(item)}>
                          <Ionicons
                            name="trash-outline"
                            size={20}
                            color={colors.danger}
                          />
                        </Pressable>
                      </>
                    )}
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      </View>

      {!p.readOnly && (
        <Pressable
          onPress={openNew}
          style={{
            position: "absolute",
            right: 18,
            bottom: 18 + insets.bottom,
            width: s(56),
            height: s(56),
            borderRadius: s(28),
            backgroundColor: colors.primary,
            alignItems: "center",
            justifyContent: "center",
            elevation: 6,
          }}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </Pressable>
      )}

      {/* Add / edit sheet */}
      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <Pressable
            style={{
              flex: 1,
              backgroundColor: "#000a",
              justifyContent: isTablet ? "center" : "flex-end",
            }}
            onPress={() => setOpen(false)}
          >
            <Pressable
              style={{
                backgroundColor: colors.bg,
                maxHeight: "92%",
                width: "100%",
                maxWidth: 560,
                alignSelf: "center",
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                borderBottomLeftRadius: isTablet ? 20 : 0,
                borderBottomRightRadius: isTablet ? 20 : 0,
                padding: s(18),
                paddingBottom: 18 + insets.bottom,
              }}
            >
              <Text
                style={{
                  color: colors.text,
                  fontSize: s(18),
                  fontWeight: "700",
                  marginBottom: 14,
                }}
              >
                {editId ? "Edit" : "Add"}
              </Text>
              <ScrollView keyboardShouldPersistTaps="handled">
                {p.fields.map(renderField)}
              </ScrollView>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 8,
                }}
              >
                <Btn
                  label="Cancel"
                  kind="ghost"
                  onPress={() => setOpen(false)}
                />
                <Btn label={saving ? "Saving…" : "Save"} onPress={save} />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* Read-only detail (audit log) */}
      <Modal
        visible={!!detail}
        transparent
        animationType="fade"
        onRequestClose={() => setDetail(null)}
      >
        <Pressable
          style={{
            flex: 1,
            backgroundColor: "#000a",
            justifyContent: "center",
            padding: 16,
          }}
          onPress={() => setDetail(null)}
        >
          <Pressable
            style={{
              backgroundColor: colors.card,
              borderRadius: 16,
              padding: 16,
              maxHeight: "85%",
              maxWidth: 640,
              width: "100%",
              alignSelf: "center",
            }}
          >
            <ScrollView>
              <Text
                style={{
                  color: colors.text,
                  fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
                  fontSize: s(12),
                }}
              >
                {JSON.stringify(detail, null, 2)}
              </Text>
            </ScrollView>
            <View style={{ alignItems: "flex-end", marginTop: 10 }}>
              <Btn label="Close" onPress={() => setDetail(null)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
