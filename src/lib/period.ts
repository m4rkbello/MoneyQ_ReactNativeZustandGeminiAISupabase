export type Period = "day" | "week" | "month" | "year" | "all";
export const PERIODS: { key: Period; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
  { key: "year", label: "Year" },
  { key: "all", label: "All" },
];
const p2 = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) =>
  `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

export function rangeOf(p: Period, offset = 0) {
  const d = new Date();
  if (p === "all")
    return { from: "1900-01-01", to: "2999-12-31", label: "All time" };
  if (p === "day") {
    d.setDate(d.getDate() + offset);
    const s = iso(d);
    return { from: s, to: s, label: offset === 0 ? "Today" : s };
  }
  if (p === "week") {
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7); // Monday
    const from = iso(d);
    d.setDate(d.getDate() + 6);
    return {
      from,
      to: iso(d),
      label: offset === 0 ? "This week" : `${from} → ${iso(d)}`,
    };
  }
  if (p === "month") {
    d.setDate(1);
    d.setMonth(d.getMonth() + offset);
    const from = iso(d);
    const label = d.toLocaleString("en-PH", { month: "long", year: "numeric" });
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    return { from, to: iso(d), label };
  }
  const y = d.getFullYear() + offset;
  return { from: `${y}-01-01`, to: `${y}-12-31`, label: String(y) };
}
