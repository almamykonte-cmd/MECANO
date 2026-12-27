"use client";

import { useState } from "react";

const demoRequests = [
  { id: "DÉMO-024", part: "Alternateur", car: "Toyota RAV4 2020", district: "Mermoz", status: "2 réponses" },
  { id: "DÉMO-019", part: "Calculateur moteur", car: "Hyundai Tucson 2022", district: "Grand Yoff", status: "En recherche" },
];

export function DemoDashboard() {
  const [view, setView] = useState<"garage" | "seller">("garage");
  const [submitted, setSubmitted] = useState(false);
  const [responded, setResponded] = useState(false);
  return <>
    <header className="topbar"><a className="wordmark" href="#">Pièce<span>Directe</span></a><nav className="role-tabs" aria-label="Vues de démonstration">{[["garage", "Garage"], ["seller", "Vendeur"]].map(([key, label]) => <button key={key} className={view === key ? "selected" : ""} onClick={() => setView(key as "garage" | "seller")}>{label}</button>)}</nav><span className="demo-label">Aperçu fictif</span></header>
    <main className="page-wrap">
      <div className="eyebrow">Aperçu du produit · Dakar</div>
      <div className="page-heading"><div><h1>{view === "garage" ? "Trouver une pièce" : "Demandes reçues"}</h1><p className="muted">Mode démonstration : ces garages, vendeurs et demandes sont fictifs.</p></div><span className="badge badge-ok">Données de démonstration</span></div>
      {view === "garage" && <div className="columns"><section className="panel"><h2>Nouvelle demande</h2><p className="muted">Décris la pièce une fois; le routage cherche les vendeurs adaptés.</p><form className="form-grid" onSubmit={(event) => { event.preventDefault(); setSubmitted(true); }}><label>Marque<select required><option>Toyota</option><option>Peugeot</option><option>Hyundai</option><option>Mercedes-Benz</option><option>Autre</option></select></label><label>Modèle<input required placeholder="Ex. Corolla" /></label><label>Année<input inputMode="numeric" placeholder="Ex. 2021" /></label><label>Catégorie<select><option>Carrosserie</option><option>Mécanique</option><option>Électricité</option><option>Freinage</option><option>Autre</option></select></label><label className="full">Pièce recherchée<input required placeholder="Ex. optique avant gauche" /></label><label>Référence (si connue)<input placeholder="Référence" /></label><label>Quartier<input required placeholder="Ex. Parcelles" /></label><label className="full">Photo (facultative)<input type="file" accept="image/*" /></label><button className="button button-primary full">Envoyer la demande</button></form>{submitted && <p className="notice">Demande de démonstration créée. Aucun message réel n’a été envoyé.</p>}</section><section className="panel"><h2>Mes demandes</h2>{demoRequests.map((request) => <article className="request-card" key={request.id}><div className="card-line"><strong>{request.id}</strong><span className="badge badge-warn">{request.status}</span></div><h3>{request.part} · {request.car}</h3><p className="muted">{request.district} · demande fictive</p></article>)}</section></div>}
      {view === "seller" && <div className="columns"><section className="panel"><h2>Demande ciblée</h2><article className="request-card"><div className="card-line"><strong>DÉMO-031</strong><span className="badge badge-warn">Nouvelle</span></div><h3>Optique gauche · Toyota Corolla 2021</h3><p className="muted">Parcelles · Toyota / catégorie carrosserie · exemple fictif</p><p className="match-reason">Cette demande correspond à la spécialité déclarée du vendeur de démonstration.</p><button className="button button-primary" onClick={() => setResponded(true)}>{responded ? "Réponse enregistrée" : "Répondre à la demande"}</button>{responded && <p className="notice">Réponse simulée enregistrée dans cette démonstration.</p>}</article></section><section className="panel"><h2>Profil vendeur</h2><p>Spécialités : Toyota, Nissan</p><p>Catégories : carrosserie, mécanique</p><p>Zone : Dakar</p><p className="muted">Dans la version connectée, ces critères déterminent le routage automatique.</p></section></div>}
    </main>
  </>;
}
