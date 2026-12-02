import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createAdminSupabase,
  createServerSupabase,
} from "@/utils/supabase/server";

export async function requireAdmin() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error || profile?.role !== "admin") return null;

  return {
    user,
    admin: createAdminSupabase() as SupabaseClient,
  };
}
