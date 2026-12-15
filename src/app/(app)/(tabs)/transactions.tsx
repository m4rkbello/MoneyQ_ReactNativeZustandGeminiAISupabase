import { useLocalSearchParams } from "expo-router";
import { useEffect } from "react";

import { CrudList } from "@/components/crud/CrudList";
import { transactionsModule } from "@/modules/transactions";
import { useTransactions } from "@/stores";

export default function TransactionsScreen() {
  const { type, from, to } = useLocalSearchParams<{
    type?: string;
    from?: string;
    to?: string;
  }>();
  useEffect(() => {
    if (!type && !from && !to) return;
    useTransactions.getState().setFilters({
      since: from?.startsWith("1900") ? "" : (from ?? ""),
      until: to?.startsWith("2999") ? "" : (to ?? ""),
      eq: type ? { type } : {},
    });
  }, [type, from, to]);
  return <CrudList mod={transactionsModule} />;
}
