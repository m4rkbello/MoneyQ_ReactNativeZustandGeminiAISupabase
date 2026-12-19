import { createClient } from "npm:@supabase/supabase-js@2";

type Insight = { kind: string; title: string; summary: string };
type ProviderName = "gemini" | "deepseek" | "grok";

const TIMEOUT_MS = 15_000; // switch to next AI if no response within 15s

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const SYSTEM_PROMPT =
  "You are MoneyQ AI, a friendly personal finance coach inside the MoneyQ app. " +
  "Address the user by their first name (user_name) in the first insight. " +
  "Return 3 to 5 short, specific, actionable insights. Use the given currency. " +
  "Mention real numbers. Do not invent data. " +
  'Respond ONLY with valid JSON matching: {"insights":[{"kind":"spending"|"budget"|"saving"|"debt"|"tip","title":"string","summary":"string"}]}.';

async function callGemini(
  context: unknown,
): Promise<{ provider: ProviderName; model: string; insights: Insight[] }> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) throw new Error("Missing GEMINI_API_KEY");

  const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [
          { role: "user", parts: [{ text: JSON.stringify(context) }] },
        ],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);

  const out = await res.json();
  const text = out.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
  return {
    provider: "gemini",
    model,
    insights: JSON.parse(text).insights ?? [],
  };
}

async function callOpenAICompatible(
  provider: ProviderName,
  url: string,
  apiKey: string | undefined,
  model: string,
  context: unknown,
): Promise<{ provider: ProviderName; model: string; insights: Insight[] }> {
  if (!apiKey) throw new Error(`Missing API key for ${provider}`);

  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(context) },
      ],
    }),
  });
  if (!res.ok)
    throw new Error(`${provider} ${res.status}: ${await res.text()}`);

  const out = await res.json();
  const text = out.choices?.[0]?.message?.content ?? "{}";
  return { provider, model, insights: JSON.parse(text).insights ?? [] };
}

async function generateWithFallback(
  context: unknown,
  forcedProvider?: ProviderName,
) {
  const allProviders: {
    name: ProviderName;
    run: () => Promise<{
      provider: ProviderName;
      model: string;
      insights: Insight[];
    }>;
  }[] = [
    { name: "gemini", run: () => callGemini(context) },
    {
      name: "deepseek",
      run: () =>
        callOpenAICompatible(
          "deepseek",
          "https://api.deepseek.com/chat/completions",
          Deno.env.get("DEEPSEEK_API_KEY"),
          Deno.env.get("DEEPSEEK_MODEL") ?? "deepseek-chat",
          context,
        ),
    },
    {
      name: "grok",
      run: () =>
        callOpenAICompatible(
          "grok",
          "https://api.x.ai/v1/chat/completions",
          Deno.env.get("XAI_API_KEY"),
          Deno.env.get("GROK_MODEL") ?? "grok-3-mini",
          context,
        ),
    },
  ];

  const queue = forcedProvider
    ? allProviders.filter((p) => p.name === forcedProvider)
    : allProviders;

  const errors: string[] = [];
  for (const p of queue) {
    try {
      const result = await p.run();
      if (result.insights.length > 0) {
        console.log(`Success with ${p.name} (${result.model})`);
        return result;
      }
      errors.push(`${p.name}: empty insights`);
    } catch (e) {
      const msg = (e as Error).message;
      console.warn(`${p.name} failed (${msg}), switching to next...`);
      errors.push(`${p.name}: ${msg}`);
    }
  }
  throw new Error(`All AI providers failed: ${errors.join(" | ")}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // Optional body for testing a specific provider: { "provider": "deepseek" }
    const body = await req.json().catch(() => ({}));
    const forcedProvider = body?.provider as ProviderName | undefined;

    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: {
        headers: { Authorization: req.headers.get("Authorization") ?? "" },
      },
    });
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    // daily AI quota (protects the Gemini free tier); see consume_ai_quota in 0002 migration
    const { data: allowed } = await admin.rpc("consume_ai_quota", {
      p_user: user.id,
      p_feature: "insights",
      p_default_limit: Number(Deno.env.get("AI_DAILY_LIMIT") ?? 20),
    });
    if (allowed === false)
      return json({ error: "Daily AI limit reached (or AI is off in settings). Try again tomorrow." }, 429);
    const { data: last } = await admin
      .from("ai_insights")
      .select("created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last && Date.now() - Date.parse(last.created_at) < 60_000)
      return json(
        { error: "Please wait a minute before asking MoneyQ AI again." },
        429,
      );

    const month = new Date().toISOString().slice(0, 7) + "-01";
    const [bal, sum, bud, spend, goals, debts, rec, prof] = await Promise.all([
      db.from("v_account_balances").select("name, balance"),
      db
        .from("v_monthly_summary")
        .select("month, income, expense")
        .order("month", { ascending: false })
        .limit(3),
      db.from("v_budget_status").select("category, monthly_limit, spent"),
      db
        .from("v_category_spend")
        .select("category, spent")
        .eq("month", month)
        .order("spent", { ascending: false })
        .limit(8),
      db.from("v_goal_progress").select("name, target, saved"),
      db
        .from("v_debt_status")
        .select("direction, remaining")
        .gt("remaining", 0),
      db.from("recurring_transactions").select("type, amount, every, active"),
      db.from("profiles").select("currency, full_name").maybeSingle(),
    ]);

    const meta = user.user_metadata ?? {};
    const fullName = String(
      prof.data?.full_name ?? meta.full_name ?? meta.name ?? "there",
    );

    const context = {
      user_name: fullName.split(" ")[0],
      currency: prof.data?.currency ?? "PHP",
      today: new Date().toISOString().slice(0, 10),
      balances: bal.data,
      monthly_summary: sum.data,
      budgets: bud.data,
      top_spending_this_month: spend.data,
      goals: goals.data,
      debts: debts.data,
      recurring: rec.data,
    };

    const { provider, model, insights } = await generateWithFallback(
      context,
      forcedProvider,
    );

    // Delete previous insights so only this generation is displayed
    const { error: delError } = await admin
      .from("ai_insights")
      .delete()
      .eq("user_id", user.id);
    if (delError) return json({ error: delError.message }, 500);

    const { error } = await admin.from("ai_insights").insert(
      insights.map((i) => ({
        user_id: user.id,
        kind: i.kind,
        title: i.title,
        summary: i.summary,
        data: {},
        model,
      })),
    );
    if (error) return json({ error: error.message }, 500);

    await admin.from("notifications").insert({
      user_id: user.id,
      kind: "insight",
      title: "New MoneyQ AI insights",
      body: insights[0].title,
    });

    const { data: tokens } = await admin
      .from("push_tokens")
      .select("token")
      .eq("user_id", user.id);
    if (tokens?.length) {
      await fetch("https://exp.host/--/api/v2/push/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          tokens.map((t) => ({
            to: t.token,
            title: "New financial insights",
            body: insights[0].title,
          })),
        ),
      });
    }

    return json({ ok: true, provider, model, count: insights.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 502);
  }
});
