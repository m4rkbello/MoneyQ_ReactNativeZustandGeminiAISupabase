import { createClient } from "npm:@supabase/supabase-js@2";

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
export const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

// Free-tier Flash-Lite. Override with `supabase secrets set GEMINI_MODEL=...`
export const MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";

/** Auth the caller, build clients, and spend one unit of the user's daily AI quota. */
export async function begin(req: Request, feature: string) {
  const url = Deno.env.get("SUPABASE_URL")!;
  const db = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await db.auth.getUser();
  if (!user) throw new HttpError(401, "Unauthorized");

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const limit = Number(Deno.env.get("AI_DAILY_LIMIT") ?? 20);
  const { data: ok, error } = await admin.rpc("consume_ai_quota", {
    p_user: user.id, p_feature: feature, p_default_limit: limit,
  });
  if (error) throw new HttpError(500, error.message);
  if (!ok) throw new HttpError(429, "Daily AI limit reached (or AI is turned off in settings). Try again tomorrow.");
  return { db, admin, user };
}

export class HttpError extends Error {
  constructor(public status: number, msg: string) { super(msg); }
}
export const fail = (e: unknown) =>
  e instanceof HttpError ? json({ error: e.message }, e.status) : json({ error: (e as Error).message }, 502);

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export async function gemini(opts: {
  system: string; parts: Part[]; json?: boolean; temperature?: number;
}): Promise<string> {
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) throw new HttpError(500, "Missing GEMINI_API_KEY secret");

  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        signal: AbortSignal.timeout(20_000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: opts.system }] },
          contents: [{ role: "user", parts: opts.parts }],
          generationConfig: {
            temperature: opts.temperature ?? 0.3,
            maxOutputTokens: 800,
            ...(opts.json ? { responseMimeType: "application/json" } : {}),
          },
        }),
      },
    );
    if (res.status === 429 || res.status === 503) {      // free-tier burst limit: wait once, retry
      if (attempt === 0) { await new Promise((r) => setTimeout(r, 2500)); continue; }
      throw new HttpError(429, "MoneyQ AI is busy right now. Please try again in a minute.");
    }
    if (!res.ok) throw new HttpError(502, `Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const out = await res.json();
    return out.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "";
  }
  throw new HttpError(502, "Gemini did not respond");
}

export const parseJson = (t: string) => JSON.parse(t.replace(/```json|```/g, "").trim());

/** Compact money snapshot used as chat context. */
export async function snapshot(db: ReturnType<typeof createClient>) {
  const month = new Date().toISOString().slice(0, 7) + "-01";
  const [bal, sum, bud, spend, goals, debts, prof] = await Promise.all([
    db.from("v_account_balances").select("name, balance"),
    db.from("v_monthly_summary").select("month, income, expense").order("month", { ascending: false }).limit(3),
    db.from("v_budget_status").select("category, monthly_limit, spent"),
    db.from("v_category_spend").select("category, spent").eq("month", month).order("spent", { ascending: false }).limit(8),
    db.from("v_goal_progress").select("name, target, saved"),
    db.from("v_debt_status").select("person, direction, remaining").gt("remaining", 0),
    db.from("profiles").select("currency, full_name").maybeSingle(),
  ]);
  return {
    currency: prof.data?.currency ?? "PHP",
    user_name: String(prof.data?.full_name ?? "there").split(" ")[0],
    today: new Date().toISOString().slice(0, 10),
    balances: bal.data, monthly_summary: sum.data, budgets: bud.data,
    top_spending_this_month: spend.data, goals: goals.data, debts: debts.data,
  };
}
