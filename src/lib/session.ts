import { redirect } from "next/navigation";
import type { Profile, Role } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

export async function getProfile() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, profile: null, user: null };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, profile: null, user: null };
  const { data } = await supabase.from("profiles").select("id, role, organization_id, display_name, phone").eq("id", user.id).maybeSingle();
  if (data?.organization_id) {
    const { data: organization } = await supabase.from("organizations").select("active").eq("id", data.organization_id).maybeSingle();
    if (organization?.active === false) return { supabase, profile: data as Profile, user: null };
  }
  return { supabase, profile: data as Profile | null, user };
}

export async function requireRole(role?: Role) {
  const result = await getProfile();
  if (!result.supabase) redirect("/");
  if (!result.user && result.profile) redirect("/compte-suspendu");
  if (!result.user) redirect("/connexion");
  if (!result.profile) redirect("/connexion?message=profil-manquant");
  if (role && result.profile.role !== role) redirect("/");
  return { ...result, profile: result.profile };
}
