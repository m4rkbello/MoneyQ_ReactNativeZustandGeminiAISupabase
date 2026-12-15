import { useEffect, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";

import { Chip } from "@/components/glass";
import { Brand, a } from "@/constants/brand";
import type { CrudModule } from "@/modules/types";
import { PERIODS, rangeOf, type Period } from "@/utils/period";

const valid = (s: string) => s === "" || /^\d{4}-\d{2}-\d{2}$/.test(s);

export function FilterBar({ mod }: { mod: CrudModule }) {
  const filters = mod.useStore((s) => s.filters);
  const setFilters = mod.useStore((s) => s.setFilters);
  const [from, setFrom] = useState(filters.since);
  const [to, setTo] = useState(filters.until);
  useEffect(() => {
    setFrom(filters.since);
    setTo(filters.until);
  }, [filters.since, filters.until]);

  const quick = (p: Period) => {
    if (p === "all") return setFilters({ since: "", until: "" });
    const r = rangeOf(p);
    setFilters({ since: r.from, until: r.to });
  };
  const commit = () =>
    valid(from) && valid(to) && setFilters({ since: from, until: to });
  const isActive = (p: Period) => {
    if (p === "all") return !filters.since && !filters.until;
    const r = rangeOf(p);
    return filters.since === r.from && filters.until === r.to;
  };
  const input = {
    flex: 1,
    color: Brand.sage,
    borderWidth: 1,
    borderColor: a(Brand.sage, 0.28),
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: a(Brand.sage, 0.1),
  } as const;

  return (
    <View style={{ gap: 10 }}>
      {mod.dated && (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
          >
            {PERIODS.map((p) => (
              <Chip
                key={p.key}
                label={p.key === "day" ? "Today" : p.label}
                active={isActive(p.key)}
                onPress={() => quick(p.key)}
              />
            ))}
          </ScrollView>
          <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
            <TextInput
              value={from}
              onChangeText={setFrom}
              onEndEditing={commit}
              onSubmitEditing={commit}
              placeholder="From YYYY-MM-DD"
              placeholderTextColor={a(Brand.sage, 0.5)}
              style={input}
            />
            <Text style={{ color: Brand.sage }}>→</Text>
            <TextInput
              value={to}
              onChangeText={setTo}
              onEndEditing={commit}
              onSubmitEditing={commit}
              placeholder="To YYYY-MM-DD"
              placeholderTextColor={a(Brand.sage, 0.5)}
              style={input}
            />
          </View>
        </>
      )}
      {mod.chips?.map((c) => (
        <ScrollView
          key={c.key}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          <Chip
            label={`All ${c.label.toLowerCase()}s`}
            active={!filters.eq[c.key]}
            onPress={() => setFilters({ eq: { ...filters.eq, [c.key]: "" } })}
          />
          {c.options.map((o) => (
            <Chip
              key={o.value}
              label={o.label}
              active={filters.eq[c.key] === o.value}
              onPress={() =>
                setFilters({ eq: { ...filters.eq, [c.key]: o.value } })
              }
            />
          ))}
        </ScrollView>
      ))}
    </View>
  );
}
