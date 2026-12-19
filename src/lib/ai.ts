import { supabase } from "@/lib/supabase";

/** Calls an edge function and surfaces the real server message (not the generic "non-2xx"). */
export async function callFn<T = any>(name: string, body: unknown): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const b = await (error as any).context?.json?.().catch(() => null);
    throw new Error(b?.error ?? b?.message ?? error.message);
  }
  return data as T;
}

export type Draft = {
  type: "income" | "expense";
  amount: number | null;
  note: string;
  occurred_on: string;
  category_id: string | null;
  account_id?: string | null;
};
