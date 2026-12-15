import { createClient } from "npm:@supabase/supabase-js@2";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    // Client acting as the user, so RLS limits every read to their own rows
    const db = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: {
        headers: { Authorization: req.headers.get("Authorization") ?? "" },
      },
    });
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user) return json({ error: "Unauthorized" }, 401);

    // Edit 2: service-role client, created once here, plus the 1 minute cooldown
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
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
      // Edit 1: also read full_name
      db.from("profiles").select("currency, full_name").maybeSingle(),
    ]);

    // Edit 3: the user's name (profile first, then the Google account name)
    const meta = user.user_metadata ?? {};
    const fullName = String(
      prof.data?.full_name ?? meta.full_name ?? meta.name ?? "there",
    );

    // Aggregates only: no notes or personal text are sent to Gemini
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

    const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": Deno.env.get("GEMINI_API_KEY")!,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                // Edit 4: MoneyQ AI system prompt
                text:
                  "You are MoneyQ AI, a friendly personal finance coach inside the MoneyQ app. Address the user by their " +
                  "first name (user_name) in the first insight. Return 3 to 5 short, specific, actionable insights. " +
                  "Use the given currency. Mention real numbers. Do not invent data.",
              },
            ],
          },
          contents: [
            { role: "user", parts: [{ text: JSON.stringify(context) }] },
          ],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
            responseSchema: {
              type: "OBJECT",
              properties: {
                insights: {
                  type: "ARRAY",
                  items: {
                    type: "OBJECT",
                    properties: {
                      kind: {
                        type: "STRING",
                        enum: ["spending", "budget", "saving", "debt", "tip"],
                      },
                      title: { type: "STRING" },
                      summary: { type: "STRING" },
                    },
                    required: ["kind", "title", "summary"],
                  },
                },
              },
              required: ["insights"],
            },
          },
        }),
      },
    );
    if (!res.ok)
      return json(
        { error: `Gemini error ${res.status}: ${await res.text()}` },
        502,
      );

    const out = await res.json();
    const text = out.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    const insights: { kind: string; title: string; summary: string }[] =
      JSON.parse(text).insights ?? [];
    if (!insights.length) return json({ error: "No insights returned" }, 502);

    // Write with the service role, but only for the user we just verified
    // (the `const admin = ...` line was moved up, so it is not repeated here)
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

    // Optional: push notification to this user's devices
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
    return json({ ok: true, count: insights.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
