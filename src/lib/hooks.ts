import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { supabase } from "./supabase";

export type Opt = { label: string; value: string };

/** Loads a table (reloads every time the screen is focused). */
export function useRows(table: string, orderBy = "name") {
  const [rows, setRows] = useState<any[]>([]);
  useFocusEffect(
    useCallback(() => {
      let on = true;
      supabase
        .from(table)
        .select("*")
        .order(orderBy)
        .limit(1000)
        .then(({ data }) => {
          if (on) setRows(data ?? []);
        });
      return () => {
        on = false;
      };
    }, [table, orderBy]),
  );
  return rows;
}

export const toOptions = (rows: any[], label = "name"): Opt[] =>
  rows.map((r) => ({ label: String(r[label]), value: r.id }));

export const nameMap = (rows: any[]) =>
  Object.fromEntries(rows.map((r) => [r.id, r.name])) as Record<string, string>;
