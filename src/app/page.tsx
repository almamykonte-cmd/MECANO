import Image from "next/image";
import Link from "next/link";
import { GarageWhatsAppRequest } from "@/components/garage-whatsapp-request";
import { DemoDashboard } from "@/components/demo-dashboard";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function HomePage() {
  const supabase = await createClient();
  if (!supabase) {
    if (process.env.NODE_ENV === "production") return <main className="auth-wrap"><section className="panel"><h1>Configuration requise</h1><p className="muted">L’application de production n’est pas reliée à son projet Supabase.</p></section></main>;
    return <DemoDashboard />;
  }

  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role === "garage") redirect("/garage");
    if (profile?.role === "seller") redirect("/vendeur");
    if (profile?.role === "admin") redirect("/admin");
    redirect("/connexion?message=profil-manquant");
  }

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "") ?? "";
  return <>
    <header className="public-header">
      <Link className="wordmark" href="/" aria-label="Pièce Directe, accueil">Pièce<span>Directe</span></Link>
      <nav className="public-nav" aria-label="Navigation principale">
        <a href="#fonctionnement">Comment ça marche</a>
        <a href="#vendeurs">Espace vendeur</a>
      </nav>
      <Link className="button button-secondary" href="/connexion">Connexion professionnelle</Link>
    </header>

    <main className="landing-main">
      <section className="hero-card" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow eyebrow-light">Pièces automobiles · Dakar</div>
          <h1 id="hero-title">La pièce rare, recherchée par les bons vendeurs.</h1>
          <p className="hero-lead">Pour une voiture récente ou difficile à trouver, envoie les détails sur WhatsApp. Pièce Directe met ta demande en relation avec des vendeurs spécialisés.</p>
          <a className="button button-bright hero-cta" href="#demande">Décrire ma demande <span aria-hidden="true">↓</span></a>
          <div className="hero-points" aria-label="Avantages pour les garages">
            <span><b aria-hidden="true">✓</b> Gratuit pour les garages</span>
            <span><b aria-hidden="true">✓</b> Sans adresse e-mail</span>
          </div>
        </div>
        <div className="hero-media">
          <Image src="/images/pieces-hero.png" alt="Pièces automobiles : alternateur, frein, phare et filtre" width={1536} height={1024} priority className="hero-image" />
          <span className="hero-image-label">Garages et vendeurs · Sénégal</span>
        </div>
      </section>

      <section className="landing-content" id="demande" aria-label="Demande de pièce sur WhatsApp">
        <article className="panel request-panel">
          <div className="section-kicker">Pour les garages · gratuit</div>
          <h2>Prépare ta demande</h2>
          <p className="muted">Indique le véhicule, la pièce et ton quartier. WhatsApp s’ouvrira avec le message prêt à relire et envoyer.</p>
          <GarageWhatsAppRequest whatsappNumber={whatsappNumber} />
          <p className="privacy-note">Tu peux ajouter une photo ou un message vocal directement dans WhatsApp. Rien n’est envoyé avant que tu appuies sur « Envoyer » dans la conversation.</p>
        </article>

        <article className="seller-intro panel" id="vendeurs">
          <div className="section-kicker">Pour les vendeurs</div>
          <h2>Des demandes liées à tes spécialités</h2>
          <p className="muted">Déclare les marques, familles de pièces et zones que tu connais. Consulte les demandes qui te sont adressées, réponds avec les informations vérifiées et suis ton activité.</p>
          <div className="specialty-chips" aria-label="Exemples de spécialités">
            <span>Véhicules français</span><span>Véhicules japonais</span><span>Véhicules allemands</span><span>Autres spécialités</span>
          </div>
          <div className="seller-actions">
            <Link className="button button-primary" href="/inscription?role=seller">Créer mon espace vendeur</Link>
            <Link className="role-link" href="/connexion">J’ai déjà un compte</Link>
          </div>
          <div className="seller-note"><span aria-hidden="true">↗</span><p>Quand un garage répond sur WhatsApp, tu peux enregistrer ta proposition et lui ouvrir un message déjà préparé.</p></div>
        </article>
      </section>

      <section className="how-section" id="fonctionnement" aria-labelledby="how-title">
        <div className="section-heading"><div className="section-kicker">Simple et direct</div><h2 id="how-title">Comment ça marche</h2></div>
        <div className="how-grid">
          <article className="how-card"><span className="how-number">1</span><h3>Le garage décrit la pièce</h3><p>Marque, modèle, pièce et quartier. Une référence ou une photo peut aider, mais reste facultative.</p></article>
          <article className="how-card"><span className="how-number">2</span><h3>La demande est orientée</h3><p>L’équipe Pièce Directe la transmet aux vendeurs dont les marques et spécialités correspondent.</p></article>
          <article className="how-card"><span className="how-number">3</span><h3>Le vendeur répond sur WhatsApp</h3><p>Prix, origine, état et délai sont précisés. La compatibilité doit toujours être vérifiée avant l’achat.</p></article>
        </div>
      </section>

      <footer className="landing-footer"><Link className="wordmark" href="/">Pièce<span>Directe</span></Link><span>Service professionnel de recherche de pièces automobiles à Dakar.</span></footer>
    </main>

    <nav className="mobile-dock" aria-label="Actions rapides">
      <a href="#demande">Demander une pièce</a>
      <Link href="/inscription?role=seller">Espace vendeur</Link>
    </nav>
  </>;
}
