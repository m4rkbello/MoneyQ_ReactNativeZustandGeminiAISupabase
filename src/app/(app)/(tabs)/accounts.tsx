import EntityList from "@/components/EntityList";
import { accountsService } from "@/services";

export default function Accounts() {
  return (
    <EntityList
      entity="accounts"
      service={accountsService}
      title={(a: any) => a.name}
      subtitle={(a: any) => a.type}
    />
  );
}
