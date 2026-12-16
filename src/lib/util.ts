import { Alert, Platform } from "react-native";
import { supabase } from "./supabase";

export const money = (n: number, cur = "PHP") => {
  try {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: cur,
    }).format(n || 0);
  } catch {
    return `${cur} ${(n || 0).toFixed(2)}`;
  }
};

export const today = () => new Date().toISOString().slice(0, 10);
export const monthStart = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");
};

/** Add a Postgres interval string ('1 mon', '7 days', '1 year') to a YYYY-MM-DD date. */
export function addInterval(date: string, every: string) {
  const m = /(\d+)\s*(day|mon|year)/.exec(every || "1 mon");
  const n = m ? Number(m[1]) : 1;
  const unit = m ? m[2] : "mon";
  const d = new Date(date + "T00:00:00");
  if (unit === "day") d.setDate(d.getDate() + n);
  else if (unit === "mon") d.setMonth(d.getMonth() + n);
  else d.setFullYear(d.getFullYear() + n);
  return d.toLocaleDateString("en-CA");
}

export function notify(title: string, msg: string) {
  if (Platform.OS === "web") window.alert(`${title}\n${msg}`);
  else Alert.alert(title, msg);
}

export function confirmDelete(
  msg = "This cannot be undone.",
): Promise<boolean> {
  if (Platform.OS === "web")
    return Promise.resolve(window.confirm(`Delete?\n${msg}`));
  return new Promise((res) =>
    Alert.alert("Delete?", msg, [
      { text: "Cancel", style: "cancel", onPress: () => res(false) },
      { text: "Delete", style: "destructive", onPress: () => res(true) },
    ]),
  );
}

export function computeBalances(accounts: any[], txs: any[]) {
  const bal: Record<string, number> = {};
  accounts.forEach((a) => (bal[a.id] = Number(a.opening_balance) || 0));
  txs.forEach((t) => {
    const amt = Number(t.amount) || 0;
    if (t.type === "income") bal[t.account_id] = (bal[t.account_id] ?? 0) + amt;
    else if (t.type === "expense")
      bal[t.account_id] = (bal[t.account_id] ?? 0) - amt;
    else if (t.type === "transfer") {
      bal[t.account_id] = (bal[t.account_id] ?? 0) - amt;
      if (t.to_account_id)
        bal[t.to_account_id] = (bal[t.to_account_id] ?? 0) + amt;
    }
  });
  return bal;
}

/** Sum `amount` of a child table grouped by a foreign key. */
export async function sumBy(
  table: string,
  key: string,
  filter?: (q: any) => any,
) {
  let q: any = supabase.from(table).select(`${key}, amount`).limit(5000);
  if (filter) q = filter(q);
  const { data } = await q;
  const out: Record<string, number> = {};
  (data ?? []).forEach((r: any) => {
    if (r[key]) out[r[key]] = (out[r[key]] ?? 0) + Number(r.amount || 0);
  });
  return out;
}
