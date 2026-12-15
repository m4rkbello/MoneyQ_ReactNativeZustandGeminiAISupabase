export type Period = "day" | "week" | "month" | "year" | "all";
export const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
  { key: "all", label: "All" },
];

const fmt = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function rangeOf(p: Period, now = new Date()) {
  const y = now.getFullYear(),
    m = now.getMonth(),
    d = now.getDate();
  if (p === "day") return { from: fmt(now), to: fmt(now) };
  if (p === "week") {
    const dow = (now.getDay() + 6) % 7; // Monday start
    return {
      from: fmt(new Date(y, m, d - dow)),
      to: fmt(new Date(y, m, d - dow + 6)),
    };
  }
  if (p === "month")
    return { from: fmt(new Date(y, m, 1)), to: fmt(new Date(y, m + 1, 0)) };
  if (p === "year") return { from: `${y}-01-01`, to: `${y}-12-31` };
  return { from: "", to: "" };
}
