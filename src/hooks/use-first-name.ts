import { useAuth } from "@/stores/auth";

export function useFirstName() {
  const u = useAuth((s) => s.session?.user);
  const m = u?.user_metadata ?? {};
  const full = String(
    m.full_name ?? m.name ?? u?.email?.split("@")[0] ?? "there",
  );
  return full.split(" ")[0];
}
