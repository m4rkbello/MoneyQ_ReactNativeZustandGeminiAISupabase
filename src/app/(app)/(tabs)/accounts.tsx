import { View } from "react-native";

import { CrudList } from "@/components/crud/CrudList";
import { ScreenHeader } from "@/components/ui";
import { accountsModule } from "@/modules/account";

export default function Accounts() {
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Accounts" subtitle="Cash, bank, e-wallet, credit" />
      <CrudList mod={accountsModule} embedded />
    </View>
  );
}
