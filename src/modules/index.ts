import { accountsModule } from "./account";
import { aiInsightsModule } from "./aiInsights";
import { budgetsModule } from "./budgets";
import { categoriesModule } from "./categories";
import { chatMessagesModule } from "./chatMessages";
import { debtPaymentsModule } from "./debtPayments";
import { debtsModule } from "./debts";
import { goalContributionsModule } from "./goalContributions";
import { goalsModule } from "./goals";
import { opts } from "./helper";
import { profilesModule } from "./profile";
import { pushTokensModule } from "./pushTokens";
import { recurringModule } from "./recurring";
import { transactionsModule } from "./transactions";
import type { CrudModule } from "./types";

const typeChip = (...v: string[]) => ({
  key: "type",
  label: "Type",
  options: opts(...v),
});

const FILTERS: Record<string, Pick<CrudModule, "dated" | "chips">> = {
  transactions: {
    dated: true,
    chips: [typeChip("income", "expense", "transfer")],
  },
  accounts: { chips: [typeChip("cash", "bank", "ewallet", "credit")] },
  categories: {
    chips: [{ key: "kind", label: "Kind", options: opts("income", "expense") }],
  },
  recurring_transactions: {
    dated: true,
    chips: [typeChip("income", "expense")],
  },
  goal_contributions: { dated: true },
  debts: {
    chips: [
      {
        key: "direction",
        label: "Direction",
        options: opts("i_owe", "owed_to_me"),
      },
    ],
  },
  debt_payments: { dated: true },
  ai_insights: { dated: true },
  chat_messages: {
    dated: true,
    chips: [{ key: "role", label: "Role", options: opts("user", "assistant") }],
  },
};

export const MODULE_LIST: CrudModule[] = [
  transactionsModule,
  accountsModule,
  categoriesModule,
  budgetsModule,
  recurringModule,
  goalsModule,
  goalContributionsModule,
  debtsModule,
  debtPaymentsModule,
  aiInsightsModule,
  chatMessagesModule,
  profilesModule,
  pushTokensModule,
].map((m) => ({ ...m, ...FILTERS[m.table] }));

export const MODULES: Record<string, CrudModule> = Object.fromEntries(
  MODULE_LIST.map((m) => [m.table, m]),
);
export const getModule = (table?: string) =>
  table ? MODULES[table] : undefined;
