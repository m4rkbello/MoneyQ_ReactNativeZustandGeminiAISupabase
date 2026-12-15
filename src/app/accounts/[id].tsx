// app/accounts/[id].tsx
import EntityDetail from "@/components/EntityDetail";
import { accountsService } from "@/services";
export default () => <EntityDetail service={accountsService} />;
