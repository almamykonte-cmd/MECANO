import { redirect } from "next/navigation";
import { DemoDashboard } from "@/components/demo-dashboard";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  if (!supabase) {
    if (process.env.NODE_ENV === "production") return <main className="auth-wrap"><section className="panel"><h1>Configuration requise</h1><p className="muted">L’application de production n’est pas reliée à son projet Supabase.</p></section></main>;
    return <DemoDashboard />;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role === "garage") redirect("/garage");
  if (profile?.role === "seller") redirect("/vendeur");
  if (profile?.role === "admin") redirect("/admin");
  redirect("/connexion?message=profil-manquant");
}
