import { redirect } from "next/navigation";
import Link from "next/link";
import { DemoDashboard } from "@/components/demo-dashboard";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  if (!supabase) {
    if (process.env.NODE_ENV === "production") return <main className="auth-wrap"><section className="panel"><h1>Configuration requise</h1><p className="muted">L’application de production n’est pas reliée à son projet Supabase.</p></section></main>;
    return <DemoDashboard />;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return <PublicHome />;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role === "garage") redirect("/garage");
  if (profile?.role === "seller") redirect("/vendeur");
  if (profile?.role === "admin") redirect("/admin");
  redirect("/connexion?message=profil-manquant");
}

function PublicHome() {
  return <>
    <header className="landing-header">
      <Link className="wordmark" href="/">Pièce<span>Directe</span></Link>
      <Link className="button button-secondary" href="/connexion">Se connecter</Link>
    </header>
    <main className="landing-wrap">
      <section className="landing-hero">
        <div className="eyebrow">Pièces automobiles · Dakar</div>
        <h1>Les garages formulent leurs demandes. Les vendeurs répondent.</h1>
        <p className="landing-lead">Une plateforme professionnelle pour rechercher les pièces récentes ou difficiles à trouver, comparer les réponses et suivre chaque demande.</p>
      </section>
      <section className="landing-grid" aria-label="Choisir son espace professionnel">
        <article className="panel role-card">
          <div className="eyebrow">Pour les garages</div>
          <h2>Rechercher une pièce</h2>
          <p className="muted">Décris le véhicule et la pièce. Suis les vendeurs contactés et leurs propositions.</p>
          <div className="role-actions">
            <Link className="button button-primary" href="/inscription?role=garage">Créer un compte garage</Link>
            <Link className="role-link" href="/connexion">Connexion garage</Link>
          </div>
        </article>
        <article className="panel role-card">
          <div className="eyebrow">Pour les vendeurs</div>
          <h2>Recevoir des demandes ciblées</h2>
          <p className="muted">Déclare tes marques, familles de pièces et zones pour recevoir les demandes correspondantes.</p>
          <div className="role-actions">
            <Link className="button button-primary" href="/inscription?role=seller">Créer un compte vendeur</Link>
            <Link className="role-link" href="/connexion">Connexion vendeur</Link>
          </div>
        </article>
        <article className="panel role-card role-card-admin">
          <div className="eyebrow">Pour l’administration</div>
          <h2>Gérer demandes et vendeurs</h2>
          <p className="muted">Traite les demandes ambiguës, oriente vers les vendeurs, vérifie les profils et suis les notifications manuelles.</p>
          <div className="role-actions">
            <Link className="button button-secondary" href="/admin">Ouvrir l’espace admin</Link>
            <span className="small-help">Accès réservé aux comptes administrateur activés.</span>
          </div>
        </article>
      </section>
    </main>
  </>;
}
