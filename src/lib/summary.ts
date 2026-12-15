import { supabase } from "@/lib/supabase";

export type PeriodSummary = {
  income: number;
  expense: number;
  net: number;
  count: number;
  savingsRate: number; // 0.25 = 25%
};

const fmt = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function monthRange(d = new Date()) {
  return {
    from: fmt(new Date(d.getFullYear(), d.getMonth(), 1)),
    to: fmt(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
  };
}

export const peso = (n: number) =>
  (n < 0 ? "-₱" : "₱") +
  Math.abs(n)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export async function getPeriodSummary(
  from: string,
  to: string,
): Promise<PeriodSummary> {
  const { data, error } = await supabase.rpc("period_summary", {
    p_from: from,
    p_to: to,
  });
  if (error) throw error;
  const r: any = Array.isArray(data) ? data[0] : data;
  return {
    income: Number(r?.total_income ?? 0),
    expense: Number(r?.total_expense ?? 0),
    net: Number(r?.net ?? 0),
    count: Number(r?.tx_count ?? 0),
    savingsRate: Number(r?.savings_rate ?? 0),
  };
}

export type SpendingProfile = {
  label: string;
  emoji: string;
  color: string;
  message: string;
};

export function getSpendingProfile(s: PeriodSummary): SpendingProfile {
  if (s.count === 0) {
    return {
      label: "No data yet",
      emoji: "🕊️",
      color: "#64748b",
      message:
        "Add a few transactions this month and I'll tell you what kind of money person you are.",
    };
  }
  if (s.expense > s.income) {
    return {
      label: "Gastador / Big Spender",
      emoji: "💸",
      color: "#ef4444",
      message: `You spent ${peso(s.expense - s.income)} more than you earned this month. Check your budgets and cut the biggest category first.`,
    };
  }
  if (s.savingsRate >= 0.2) {
    return {
      label: "Good Money Holder",
      emoji: "🏦",
      color: "#22c55e",
      message: `You kept ${(s.savingsRate * 100).toFixed(0)}% of your income. Keep it up, and consider moving some into a goal.`,
    };
  }
  return {
    label: "Balanced Spender",
    emoji: "⚖️",
    color: "#f59e0b",
    message: `You're saving ${(s.savingsRate * 100).toFixed(0)}% of your income. Aim for 20% to become a good money holder.`,
  };
}
