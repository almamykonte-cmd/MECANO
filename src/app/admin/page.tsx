import { adminUpdateGarageAccessAction, adminUpdateRequestAction, adminUpdateSellerProfileAction, markManualNotificationSentAction, routeRequestAction } from "@/app/actions";
import { SiteHeader } from "@/components/site-header";
import { StatusBadge } from "@/components/status-badge";
import { requireRole } from "@/lib/session";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { supabase, profile } = await requireRole("admin");
  const { message } = await searchParams;
  const { data: requests } = await supabase.from("part_requests").select("*").order("created_at", { ascending: false }).limit(100);
  const { data: sellers } = await supabase.from("seller_profiles").select("organization_id, display_name, makes, origins, categories, zones, active").order("display_name");
  const { data: garageOrganizations } = await supabase.from("organizations").select("id, name, phone, district, active, created_at").eq("kind", "garage").order("created_at", { ascending: false }).limit(200);
  const ids = (requests ?? []).map((request) => request.id);
  const { data: matches } = ids.length ? await supabase.from("request_matches").select("request_id, seller_org_id").in("request_id", ids) : { data: [] };
  const { data: events } = ids.length ? await supabase.from("request_events").select("request_id, event_type, detail, created_at").in("request_id", ids).order("created_at", { ascending: false }).limit(30) : { data: [] };
  const { data: pendingNotifications } = await supabase.from("request_matches").select("id, request_id, seller_org_id").eq("notification_state", "manual_pending").order("created_at", { ascending: false }).limit(100);
  const pendingRequestIds = [...new Set((pendingNotifications ?? []).map((match) => match.request_id))];
  const pendingSellerIds = [...new Set((pendingNotifications ?? []).map((match) => match.seller_org_id))];
  const { data: notificationRequests } = pendingRequestIds.length ? await supabase.from("part_requests").select("id, request_number, part_name, vehicle_make, vehicle_model").in("id", pendingRequestIds) : { data: [] };
  const { data: notificationSellers } = pendingSellerIds.length ? await supabase.from("organizations").select("id, name, phone").in("id", pendingSellerIds) : { data: [] };
  const orgIds = [...new Set((requests ?? []).map((request) => request.garage_org_id))];
  const { data: garages } = orgIds.length ? await supabase.from("organizations").select("id, name").in("id", orgIds) : { data: [] };
  const queue = (requests ?? []).filter((request) => request.status === "needs_admin" || request.status === "needs_info" || (["routed", "offers_received"].includes(request.status) && !(matches ?? []).some((match) => match.request_id === request.id)));
  const activeSellers = (sellers ?? []).filter((seller) => seller.active);

  return <>
    <SiteHeader profile={profile} />
    <main className="page-wrap">
      <div className="eyebrow">Administration · routage automatique</div>
      <div className="page-heading"><div><h1>Demandes et exceptions</h1><p className="muted">Les cas clairs sont routés automatiquement; traite les demandes bloquées ici.</p></div><span className="badge badge-ok">Espace admin</span></div>
      {message && <div className="notice">{message}</div>}
      <section className="panel section-gap"><h2>Notifications WhatsApp à envoyer</h2><p className="muted">Ouvre WhatsApp, envoie la demande au vendeur puis marque-la comme envoyée pour conserver l’heure de suivi.</p>{(pendingNotifications ?? []).length === 0 ? <div className="empty">Aucune notification en attente.</div> : <div className="stack">{pendingNotifications!.map((match) => { const request = (notificationRequests ?? []).find((item) => item.id === match.request_id); const seller = (notificationSellers ?? []).find((item) => item.id === match.seller_org_id); const digits = (seller?.phone ?? "").replace(/\D/g, ""); const text = `Bonjour, nouvelle demande DEM-${request?.request_number ?? ""} : ${request?.part_name ?? "pièce"} pour ${request?.vehicle_make ?? "véhicule"} ${request?.vehicle_model ?? ""}. Merci de vérifier la disponibilité et la compatibilité.`; return <article className="request-card row" key={match.id}><div><strong>DEM-{request?.request_number ?? "—"} · {seller?.name ?? "Vendeur"}</strong><p className="muted">{request?.part_name ?? "Demande"} · {request?.vehicle_make ?? ""} {request?.vehicle_model ?? ""} · {seller?.phone ?? "Téléphone manquant"}</p></div><div className="inline-form">{digits && <a className="button button-secondary" href={`https://wa.me/${digits}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Ouvrir WhatsApp</a>}<form action={markManualNotificationSentAction}><input type="hidden" name="match_id" value={match.id} /><button className="button button-primary">Marquer envoyée</button></form></div></article>; })}</div>}</section>
      <section className="panel section-gap">
        <div className="card-line"><div><h2>Toutes les demandes</h2><p className="muted">Les demandes routées automatiquement sont visibles ici avec leur statut et les vendeurs sollicités. Les exceptions restent dans la file de traitement.</p></div><span className="badge badge-ok">{(requests ?? []).length} affichée(s)</span></div>
        {(requests ?? []).length === 0 ? <div className="empty">Aucune demande enregistrée.</div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Demande</th><th>Garage</th><th>Véhicule / pièce</th><th>Zone</th><th>Vendeurs sollicités</th><th>Statut</th><th>Créée</th></tr></thead><tbody>{requests!.map((request) => { const sellerNames = (matches ?? []).filter((match) => match.request_id === request.id).map((match) => (sellers ?? []).find((seller) => seller.organization_id === match.seller_org_id)?.display_name).filter((name): name is string => Boolean(name)); return <tr key={request.id}><td>DEM-{request.request_number}</td><td>{(garages ?? []).find((garage) => garage.id === request.garage_org_id)?.name ?? "—"}</td><td>{request.vehicle_make} {request.vehicle_model} · {request.part_name}</td><td>{request.district}</td><td>{sellerNames.length ? sellerNames.join(", ") : "Aucun vendeur"}</td><td><StatusBadge value={request.status} /></td><td>{new Date(request.created_at).toLocaleDateString("fr-FR")}</td></tr>; })}</tbody></table></div>}
      </section>
      <div className="columns">
        <section className="panel">
          <h2>File de traitement</h2><p className="muted">Demandes à compléter ou sans vendeur correspondant.</p>
          {queue.length === 0 ? <div className="empty">Aucune demande en attente de traitement.</div> : queue.map((request) => <article className="request-card" key={request.id}>
            <div className="card-line"><strong>DEM-{request.request_number}</strong><StatusBadge value={request.status} /></div>
            <h3>{request.part_name} · {request.vehicle_make} {request.vehicle_model} {request.vehicle_year ?? ""}</h3>
            <p className="muted">{request.part_category} · {request.district} · {request.contact_phone}</p>
            <p className="muted">Garage : {(garages ?? []).find((garage) => garage.id === request.garage_org_id)?.name ?? "Organisation"}</p>
            <details className="section-gap"><summary>Corriger les informations après confirmation</summary>
              <form action={adminUpdateRequestAction} className="form-grid section-gap"><input type="hidden" name="request_id" value={request.id} /><label>Marque<input name="vehicle_make" defaultValue={request.vehicle_make} required /></label><label>Origine<input name="vehicle_origin" defaultValue={request.vehicle_origin ?? ""} /></label><label>Modèle<input name="vehicle_model" defaultValue={request.vehicle_model} required /></label><label>Année<input name="vehicle_year" type="number" defaultValue={request.vehicle_year ?? ""} /></label><label>Pièce<input name="part_name" defaultValue={request.part_name} required /></label><label>Catégorie<input name="part_category" defaultValue={request.part_category} required /></label><label>Quartier<input name="district" defaultValue={request.district} required /></label><button className="button button-secondary full">Enregistrer les précisions</button></form>
            </details>
            <form action={routeRequestAction} className="inline-form section-gap"><input type="hidden" name="request_id" value={request.id} /><select name="seller_org_id" required defaultValue=""><option value="" disabled>Choisir un vendeur actif</option>{activeSellers.map((seller) => <option key={seller.organization_id} value={seller.organization_id}>{seller.display_name} · {seller.makes.join(", ") || "sans marque"}</option>)}</select><button className="button button-primary">Orienter vers ce vendeur</button></form>
          </article>)}
        </section>
        <section className="panel">
          <h2>Profils vendeurs</h2><p className="muted">Corrige les spécialités et suspends la réception de demandes si nécessaire.</p>
          {(sellers ?? []).length === 0 ? <div className="empty">Aucun vendeur inscrit.</div> : sellers!.map((seller) => <form action={adminUpdateSellerProfileAction} className="request-card auth-form" key={seller.organization_id}>
            <input type="hidden" name="organization_id" value={seller.organization_id} /><strong>{seller.display_name}</strong>
            <label>Marques<input name="makes" defaultValue={seller.makes.join(", ")} /></label><label>Origines<input name="origins" defaultValue={seller.origins.join(", ")} /></label><label>Familles de pièces<input name="categories" defaultValue={seller.categories.join(", ")} /></label><label>Zones<input name="zones" defaultValue={seller.zones.join(", ")} /></label>
            <label>Réception des demandes<select name="active" defaultValue={seller.active ? "true" : "false"}><option value="true">Active</option><option value="false">Suspendue</option></select></label><button className="button button-secondary">Enregistrer le profil</button>
          </form>)}
          <p className="footer-note">Les notifications WhatsApp restent manuelles pendant le pilote. Aucun paiement ni livraison n’est géré.</p>
        </section>
      </div>
      <section className="panel section-gap"><h2>Historique récent</h2>{(events ?? []).length === 0 ? <p className="muted">Les événements s’afficheront ici.</p> : <div className="stack">{events!.map((event, index) => { const request = (requests ?? []).find((item) => item.id === event.request_id); return <div className="row" key={`${event.request_id}-${event.created_at}-${index}`}><span><strong>DEM-{request?.request_number ?? "—"}</strong> · {event.event_type.replaceAll("_", " ")} {event.detail ? `· ${event.detail}` : ""}</span><span className="muted">{new Date(event.created_at).toLocaleString("fr-FR")}</span></div>; })}</div>}</section>
      <section className="panel section-gap"><h2>Accès garages</h2><p className="muted">Suspendre un accès empêche les comptes de l’organisation d’accéder aux demandes.</p>{(garageOrganizations ?? []).length === 0 ? <div className="empty">Aucun garage inscrit.</div> : <div className="table-wrap"><table className="data-table"><thead><tr><th>Garage</th><th>Contact</th><th>Quartier</th><th>Accès</th><th>Action</th></tr></thead><tbody>{garageOrganizations!.map((garage) => <tr key={garage.id}><td>{garage.name}</td><td>{garage.phone}</td><td>{garage.district}</td><td><StatusBadge value={garage.active ? "active" : "inactive"} /></td><td><form action={adminUpdateGarageAccessAction}><input type="hidden" name="organization_id" value={garage.id} /><input type="hidden" name="active" value={garage.active ? "false" : "true"} /><button className="button button-secondary">{garage.active ? "Suspendre" : "Réactiver"}</button></form></td></tr>)}</tbody></table></div>}</section>
    </main>
  </>;
}
