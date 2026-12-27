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
  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  const whatsappMessage = "Bonjour Pièce Directe, je suis un garage et je souhaite rechercher une pièce. Véhicule : … Pièce : … Quartier : …";
  return <>
    <header className="landing-header">
      <Link className="wordmark" href="/">Pièce<span>Directe</span></Link>
      <Link className="button button-secondary" href="/connexion">Se connecter</Link>
    </header>
    <main className="landing-wrap">
      <section className="landing-hero">
        <div className="eyebrow">Pièces automobiles · Dakar</div>
        <h1>Les garages demandent sur WhatsApp. Les vendeurs répondent.</h1>
        <p className="landing-lead">Un parcours gratuit pour les garages : envoie ta demande sur WhatsApp et reçois les propositions des vendeurs sur le même numéro.</p>
      </section>
      <section className="landing-grid" aria-label="Choisir son espace professionnel">
        <article className="panel role-card">
          <div className="eyebrow">Pour les garages</div>
          <h2>Faire une demande gratuite</h2>
          <p className="muted">Envoie les informations, une photo ou un vocal sur WhatsApp. Les réponses des vendeurs te reviennent sur WhatsApp.</p>
          <div className="role-actions">
            {whatsappNumber ? <a className="button button-primary" href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`} target="_blank" rel="noreferrer">Demander sur WhatsApp</a> : <span className="small-help">Le numéro WhatsApp sera bientôt disponible.</span>}
            <span className="small-help">Aucun abonnement ni frais Pièce Directe pour le garage.</span>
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
      </section>
    </main>
  </>;
}
