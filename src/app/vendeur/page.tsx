import { declineRequestAction, respondToRequestAction, updateSellerSpecialtiesAction } from "@/app/actions";
import { SiteHeader } from "@/components/site-header";
import { StatusBadge, formatFcfa } from "@/components/status-badge";
import { requireRole } from "@/lib/session";

function formatResponseDelay(milliseconds: number) {
  const minutes = Math.max(0, Math.round(milliseconds / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `${days} j${hours % 24 ? ` ${hours % 24} h` : ""}`;
  return `${hours} h`;
}

export default async function SellerPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { supabase, profile } = await requireRole("seller");
  const { message } = await searchParams;
  const { data: seller } = await supabase.from("seller_profiles").select("*").eq("organization_id", profile.organization_id!).maybeSingle();
  const { data: matches } = await supabase.from("request_matches").select("*").eq("seller_org_id", profile.organization_id!).order("created_at", { ascending: false }).limit(60);
  const requestIds = (matches ?? []).map((match) => match.request_id);
  const { data: requests } = requestIds.length ? await supabase.from("part_requests").select("*").in("id", requestIds).order("created_at", { ascending: false }) : { data: [] };
  const { data: offers } = requestIds.length ? await supabase.from("offers").select("*").eq("seller_org_id", profile.organization_id!).in("request_id", requestIds) : { data: [] };
  const { data: photos } = requestIds.length ? await supabase.from("request_photos").select("request_id, storage_path").in("request_id", requestIds) : { data: [] };
  const photoUrls = new Map<string, string>();
  for (const photo of photos ?? []) {
    const { data } = await supabase.storage.from("request-photos").createSignedUrl(photo.storage_path, 1800);
    if (data?.signedUrl) photoUrls.set(photo.request_id, data.signedUrl);
  }
  const requestRows = requests ?? [];
  const responseMatches = (matches ?? []).filter((match) => match.responded_at);
  const responseDurations = responseMatches
    .map((match) => new Date(match.responded_at!).getTime() - new Date(match.created_at).getTime())
    .filter((duration) => Number.isFinite(duration) && duration >= 0)
    .sort((a, b) => a - b);
  const middle = Math.floor(responseDurations.length / 2);
  const medianResponseDelay = responseDurations.length
    ? responseDurations.length % 2
      ? responseDurations[middle]
      : (responseDurations[middle - 1] + responseDurations[middle]) / 2
    : null;
  const responseRate = matches?.length ? Math.round((responseMatches.length / matches.length) * 100) : null;

  return <><SiteHeader profile={profile} /><main className="page-wrap"><div className="eyebrow">Espace vendeur · demandes ciblées</div><div className="page-heading"><div><h1>Demandes reçues</h1><p className="muted">Réponds avec les éléments que tu as pu vérifier.</p></div><span className="badge badge-ok">Dakar</span></div>{message && <div className="notice">{message}</div>}
    <section className="panel activity-panel section-gap" aria-label="Mon activité récente"><div><h2>Mon activité récente</h2><p className="muted">Indicateurs calculés sur tes 60 dernières demandes reçues.</p></div><div className="activity-stats"><article className="activity-stat"><span>Demandes reçues</span><strong>{matches?.length ?? 0}</strong></article><article className="activity-stat"><span>Réponses envoyées</span><strong>{responseMatches.length}</strong></article><article className="activity-stat"><span>Taux de réponse</span><strong>{responseRate === null ? "—" : `${responseRate} %`}</strong></article><article className="activity-stat"><span>Délai médian</span><strong>{medianResponseDelay === null ? "—" : formatResponseDelay(medianResponseDelay)}</strong></article><article className="activity-stat"><span>Propositions envoyées</span><strong>{offers?.length ?? 0}</strong></article></div></section>
    <div className="columns"><section className="panel"><h2>Boîte de demandes</h2>{requestRows.length === 0 ? <div className="empty">Aucune demande ne correspond encore à ton profil. Renseigne tes spécialités pour recevoir des demandes ciblées.</div> : requestRows.map((request) => {
      const match = (matches ?? []).find((item) => item.request_id === request.id);
      const offer = (offers ?? []).find((item) => item.request_id === request.id);
      const resultLabel = offer?.result === "in_stock" ? "Disponible en stock" : offer?.result === "colleague" ? "À demander à un collègue" : offer?.result === "searching" ? "Recherche en cours" : "Introuvable pour le moment";
      const offerMessage = offer ? [
        `Bonjour, suite à la demande DEM-${request.request_number} pour ${request.vehicle_make} ${request.vehicle_model}${request.vehicle_year ? ` ${request.vehicle_year}` : ""} :`,
        resultLabel,
        offer.proposed_part ? `Pièce proposée : ${offer.proposed_part}` : "",
        offer.reference ? `Référence : ${offer.reference}` : "",
        offer.origin ? `Origine : ${offer.origin}` : "",
        offer.condition ? `État : ${offer.condition}` : "",
        offer.price_amount !== null ? `Prix ${offer.price_type === "fixed" ? "fixe" : "négociable"} : ${formatFcfa(offer.price_amount)}` : "",
        offer.availability ? `Délai : ${offer.availability}` : "",
        offer.location ? `Lieu : ${offer.location}` : "",
        offer.warranty ? `Garantie / retour : ${offer.warranty}` : "",
        `Compatibilité : ${offer.compatibility_check === "reference" ? "référence comparée" : offer.compatibility_check === "visual" ? "comparaison visuelle" : offer.compatibility_check === "other" ? "autre vérification" : "pas encore confirmée"}`,
      ].filter(Boolean).join("\n") : "";
      const garageWhatsApp = request.contact_phone.replace(/\D/g, "");
      return <article className="request-card" key={request.id}>
        <div className="card-line"><strong>DEM-{request.request_number}</strong><StatusBadge value={match?.status ?? "sent"} /></div>
        <h3>{request.part_name} · {request.vehicle_make} {request.vehicle_model} {request.vehicle_year ?? ""}</h3>
        <p className="muted">{request.vehicle_origin ? `${request.vehicle_origin} · ` : ""}{request.part_category} · {request.district} · {request.urgency}</p>
        <p className="match-reason">Pourquoi cette demande : {match?.reason}</p>
        <p className="muted">Contact garage : <a className="link-button" href={`https://wa.me/${garageWhatsApp}`}>{request.contact_phone}</a></p>
        {request.part_reference && <p className="muted">Référence donnée : {request.part_reference}</p>}
        {photoUrls.has(request.id) && <p><a className="link-button" href={photoUrls.get(request.id)} target="_blank" rel="noreferrer">Ouvrir la photo jointe</a></p>}
        {offer ? <div className="offer">
          <div className="offer-head"><strong>{resultLabel}</strong><strong className="price">{formatFcfa(offer.price_amount)}</strong></div>
          <p className="muted">Réponse enregistrée · compatibilité : {offer.compatibility_check}</p>
          {garageWhatsApp && <a className="button button-primary section-gap" href={`https://wa.me/${garageWhatsApp}?text=${encodeURIComponent(offerMessage)}`} target="_blank" rel="noreferrer">Ouvrir WhatsApp pour envoyer la réponse</a>}
        </div> : <div className="seller-fields section-gap">
          <form action={respondToRequestAction} className="seller-fields full">
            <input type="hidden" name="request_id" value={request.id} />
            <label>Résultat<select name="result"><option value="in_stock">Disponible en stock</option><option value="colleague">À demander à un collègue</option><option value="searching">À rechercher</option><option value="unavailable">Introuvable pour le moment</option></select></label>
            <label>Pièce proposée<input name="proposed_part" /></label>
            <label>Référence<input name="reference" /></label>
            <label>Origine<select name="origin"><option value="">À préciser</option><option>Originale</option><option>OEM</option><option>Équivalent</option><option>Inconnue</option></select></label>
            <label>État<select name="condition"><option value="">À préciser</option><option>Neuve</option><option>Occasion</option></select></label>
            <label>Prix en FCFA<input name="price_amount" type="number" min="0" inputMode="numeric" /></label>
            <label>Prix<select name="price_type"><option value="negotiable">Négociable</option><option value="fixed">Fixe</option></select></label>
            <label>Disponibilité / délai<input name="availability" placeholder="Ex. aujourd’hui, demain…" /></label>
            <label>Lieu<input name="location" placeholder="Quartier ou adresse" /></label>
            <label>Compatibilité vérifiée par<select name="compatibility_check"><option value="unconfirmed">Pas encore confirmée</option><option value="reference">Référence comparée</option><option value="visual">Comparaison visuelle</option><option value="other">Autre vérification</option></select></label>
            <label>Garantie / retour<input name="warranty" /></label>
            <button className="button button-primary full">Enregistrer la réponse</button>
          </form>
          <form action={declineRequestAction} className="full"><input type="hidden" name="request_id" value={request.id} /><button className="button button-secondary">Décliner</button></form>
        </div>}
      </article>;
    })}</section>
    <section className="panel"><h2>Mes spécialités</h2><p className="muted">Sépare les éléments par des virgules. Elles servent au routage automatique.</p><form action={updateSellerSpecialtiesAction} className="auth-form section-gap"><label>Marques<input name="makes" defaultValue={(seller?.makes ?? []).join(", ")} placeholder="Toyota, Nissan" /></label><label>Origines<input name="origins" defaultValue={(seller?.origins ?? []).join(", ")} placeholder="Française, japonaise" /></label><label>Familles de pièces<input name="categories" defaultValue={(seller?.categories ?? []).join(", ")} placeholder="Mécanique, Carrosserie" /></label><label>Zones desservies<input name="zones" defaultValue={(seller?.zones ?? []).join(", ")} placeholder="Dakar, Pikine, toutes" /></label><button className="button button-primary">Enregistrer mes spécialités</button></form><p className="footer-note">Les demandes peuvent concerner une recherche auprès de collègues; indique-le dans ta réponse.</p></section></div></main></>;
}
