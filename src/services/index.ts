import type * as T from "@/types/database";
import { createService } from "./crud";

export const profilesService = createService<T.Profile, T.ProfileInput>({
  table: "profiles",
  order: { column: "created_at", ascending: false },
});
export const accountsService = createService<T.Account, T.AccountInput>({
  table: "accounts",
  order: { column: "created_at" },
  searchColumns: ["name", "type"],
});
export const categoriesService = createService<T.Category, T.CategoryInput>({
  table: "categories",
  order: { column: "name" },
  searchColumns: ["name", "kind"],
});
export const transactionsService = createService<
  T.Transaction,
  T.TransactionInput
>({
  table: "transactions",
  order: [
    { column: "occurred_on", ascending: false },
    { column: "created_at", ascending: false },
  ],
  searchColumns: ["note", "type"],
  dateColumn: "occurred_on",
});
export const budgetsService = createService<T.Budget, T.BudgetInput>({
  table: "budgets",
  order: { column: "monthly_limit", ascending: false },
});
export const recurringService = createService<T.Recurring, T.RecurringInput>({
  table: "recurring_transactions",
  order: { column: "next_run" },
  searchColumns: ["note", "type"],
  dateColumn: "next_run",
});
export const goalsService = createService<T.Goal, T.GoalInput>({
  table: "goals",
  order: { column: "name" },
  searchColumns: ["name"],
});
export const goalContributionsService = createService<
  T.GoalContribution,
  T.GoalContributionInput
>({
  table: "goal_contributions",
  order: { column: "created_at", ascending: false },
  dateColumn: "created_at",
});
export const debtsService = createService<T.Debt, T.DebtInput>({
  table: "debts",
  order: { column: "person" },
  searchColumns: ["person"],
});
export const debtPaymentsService = createService<
  T.DebtPayment,
  T.DebtPaymentInput
>({
  table: "debt_payments",
  order: { column: "paid_on", ascending: false },
  dateColumn: "paid_on",
});
export const aiInsightsService = createService<T.AiInsight, T.AiInsightInput>({
  table: "ai_insights",
  order: { column: "created_at", ascending: false },
  searchColumns: ["title", "summary", "kind"],
  dateColumn: "created_at",
});
export const chatMessagesService = createService<
  T.ChatMessage,
  T.ChatMessageInput
>({
  table: "chat_messages",
  order: { column: "created_at", ascending: false },
  searchColumns: ["content"],
  dateColumn: "created_at",
});
export const pushTokensService = createService<T.PushToken, T.PushTokenInput>({
  table: "push_tokens",
  pk: "token",
  order: { column: "token" },
  searchColumns: ["token"],
});
