import * as S from "./index";

export const registry = {
  accounts: S.accountsService,
  categories: S.categoriesService,
  transactions: S.transactionsService,
  budgets: S.budgetsService,
  recurring: S.recurringService,
  goals: S.goalsService,
  goal_contributions: S.goalContributionsService,
  debts: S.debtsService,
  debt_payments: S.debtPaymentsService,
} as const;

export type EntityKey = keyof typeof registry;
