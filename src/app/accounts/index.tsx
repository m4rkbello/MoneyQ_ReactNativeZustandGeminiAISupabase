// app/accounts/index.tsx
import EntityList from "@/components/EntityList";
import { accountsService } from "@/services";
export default function Accounts() {
  return (
    <EntityList
      service={accountsService}
      title={(a: any) => a.name}
      subtitle={(a: any) => a.type}
      right={(a: any) => String(a.balance ?? "")}
      href={(id) => `/accounts/${id}`}
    />
  );
}
