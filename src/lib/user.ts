import type { User } from "@supabase/supabase-js";

export const firstName = (u?: User | null) =>
  String(
    u?.user_metadata?.full_name ??
      u?.user_metadata?.name ??
      u?.email?.split("@")[0] ??
      "there",
  )
    .trim()
    .split(" ")[0];
