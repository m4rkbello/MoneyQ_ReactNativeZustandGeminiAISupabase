import { useAiInsights } from "@/stores";
import type { AiInsight, AiInsightInput } from "@/types/database";
import { cap } from "@/utils/format";
import { defineModule } from "../modules/helper";

export const aiInsightsModule = defineModule<AiInsight, AiInsightInput>({
  table: "ai_insights",
  title: "AI insights",
  singular: "Insight",
  useStore: useAiInsights,
  search: "server",
  searchPlaceholder: "Search insights",
  canCreate: false,
  canEdit: false,
  fields: [],
  rowTitle: (r) => r.title,
  rowSubtitle: (r) => `${cap(r.kind)} · ${r.summary}`,
});
