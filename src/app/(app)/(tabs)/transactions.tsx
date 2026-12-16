import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";

import { CrudList } from "@/components/crud/CrudList";
import { ScreenHeader } from "@/components/ui";
import { transactionsModule } from "@/modules/transactions";

export default function Transactions() {
  const { type } = useLocalSearchParams<{ type?: string }>();

  useFocusEffect(
    useCallback(() => {
      if (type !== "income" && type !== "expense") return;
      const s = transactionsModule.useStore.getState();
      if (s.filters.eq.type !== type)
        s.setFilters({ eq: { ...s.filters.eq, type } });
    }, [type]),
  );

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader
        title="Transactions"
        subtitle={
          type === "income"
            ? "Credit (Income)"
            : type === "expense"
              ? "Debit (Expenses)"
              : "All activity"
        }
      />
      <CrudList mod={transactionsModule} embedded />
    </View>
  );
}
