import { closeRequestAction, createRequestAction } from "@/app/actions";
import { SiteHeader } from "@/components/site-header";
import { StatusBadge, formatFcfa } from "@/components/status-badge";
import { requireRole } from "@/lib/session";

const categories = ["Mécanique", "Carrosserie", "Électricité", "Freinage", "Suspension", "Filtration", "Autre"];

export default async function GaragePage({ searchParams }: { searchParams: Promise<{ message?: string; created?: string }> }) {
  const { supabase, profile } = await requireRole("garage");
  const { message, created } = await searchParams;
  const { data: requests } = await supabase.from("part_requests").select("*").eq("garage_org_id", profile.organization_id!).order("created_at", { ascending: false }).limit(50);
  const requestRows = requests ?? [];
  const offerRows = requestRows.length ? (await supabase.from("offers").select("*").in("request_id", requestRows.map((request) => request.id)).order("created_at", { ascending: false })).data ?? [] : [];
  const { data: photos } = requestRows.length ? await supabase.from("request_photos").select("request_id, storage_path").in("request_id", requestRows.map((request) => request.id)) : { data: [] };
  const photoUrls = new Map<string, string>();
  for (const photo of photos ?? []) {
    const { data } = await supabase.storage.from("request-photos").createSignedUrl(photo.storage_path, 1800);
    if (data?.signedUrl) photoUrls.set(photo.request_id, data.signedUrl);
  }

  return <><SiteHeader profile={profile} /><main className="page-wrap"><div className="eyebrow">Espace garage · Dakar</div><div className="page-heading"><div><h1>Rechercher une pièce</h1><p className="muted">Envoie une demande aux vendeurs spécialisés et compare leurs réponses.</p></div><span className="badge badge-ok">Demande gratuite</span></div>
    {message && <div className="alert">{message}</div>}{created && <div className="notice">Demande DEM-{created} créée. Les notifications vendeurs restent à envoyer manuellement pendant le pilote.</div>}
    <div className="columns"><section className="panel"><h2>Nouvelle demande</h2><p className="muted">Référence, motorisation et photo sont facultatives.</p><form action={createRequestAction} className="form-grid">
      <label>Marque *<input name="vehicle_make" required placeholder="Ex. Toyota" /></label><label>Modèle *<input name="vehicle_model" required placeholder="Ex. Corolla" /></label>
      <label>Origine du véhicule (si connue)<select name="vehicle_origin"><option value="">À préciser</option><option>Japonaise</option><option>Française</option><option>Allemande</option><option>Américaine</option><option>Autre</option></select></label><label>Année<input name="vehicle_year" type="number" min="1950" max="2100" inputMode="numeric" /></label>
      <label>Motorisation (si connue)<input name="motorization" placeholder="Ex. 1.6 essence" /></label><label>Famille de pièce *<select name="part_category" required>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <label className="full">Pièce recherchée *<input name="part_name" required placeholder="Ex. optique avant gauche" /></label>
      <label>Référence (si connue)<input name="part_reference" /></label>
      <label>État ou origine souhaité(e)<select name="condition_preference"><option>Ouvert</option><option>Neuve d’origine</option><option>OEM</option><option>Occasion</option><option>Équivalent</option></select></label>
      <label>Urgence<select name="urgency"><option>Pas urgent</option><option>Sous 48 h</option><option>Aujourd’hui</option></select></label>
      <label>Quartier *<input name="district" required placeholder="Ex. Parcelles Assainies" /></label><label>WhatsApp de contact *<input name="contact_phone" required placeholder="+221 …" /></label>
      <label className="full">Photo (image, max. 6 Mo)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
      <label className="full">Précisions<textarea name="notes" rows={2} placeholder="Côté, finition, détails utiles…" /></label>
      <button className="button button-primary full">Envoyer la demande</button>
    </form></section>
    <section className="panel"><h2>Mes demandes</h2>{requestRows.length === 0 ? <div className="empty">Tes demandes apparaîtront ici.</div> : requestRows.map((request) => {
      const offers = offerRows.filter((offer) => offer.request_id === request.id);
      return <article className="request-card" key={request.id}><div className="card-line"><strong>DEM-{request.request_number}</strong><StatusBadge value={request.status} /></div><h3>{request.part_name} · {request.vehicle_make} {request.vehicle_model} {request.vehicle_year ?? ""}</h3><p className="muted">{request.district} · {request.part_category} · {new Date(request.created_at).toLocaleDateString("fr-FR")}</p>{photoUrls.has(request.id) && <p><a className="link-button" href={photoUrls.get(request.id)} target="_blank" rel="noreferrer">Ouvrir la photo jointe</a></p>}
        {offers.length === 0 ? <p className="muted section-gap">Aucune proposition enregistrée pour le moment.</p> : offers.map((offer) => <div className="offer" key={offer.id}><div className="offer-head"><strong>{offer.seller_name}</strong><strong className="price">{formatFcfa(offer.price_amount)}</strong></div><p className="muted">{offer.result === "in_stock" ? "En stock" : offer.result === "colleague" ? "Recherche auprès d’un collègue" : offer.result === "searching" ? "Recherche en cours" : "Introuvable"} · {offer.origin ?? "Origine à préciser"} · {offer.condition ?? "État à préciser"}</p><p className="muted">Compatibilité : {offer.compatibility_check === "reference" ? "référence comparée" : offer.compatibility_check === "visual" ? "comparaison visuelle" : offer.compatibility_check === "other" ? "autre vérification" : "non confirmée"} · {offer.location ?? "Lieu à préciser"}</p></div>)}
        {!(["closed", "cancelled"].includes(request.status)) && <form action={closeRequestAction} className="inline-form section-gap"><input type="hidden" name="request_id" value={request.id} /><select name="outcome" aria-label="Clôturer cette demande"><option value="found">Pièce trouvée</option><option value="no_result">Aucun résultat</option><option value="price">Prix</option><option value="delay">Délai</option><option value="compatibility">Compatibilité</option><option value="cancelled">Annuler</option></select><button className="button button-secondary">Clôturer</button></form>}
      </article>;
    })}</section></div><p className="footer-note">La compatibilité d’une pièce est déclarée par le vendeur et doit être confirmée avant tout déplacement.</p></main></>;
}
