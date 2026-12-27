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
      {view === "garage" && <div className="columns"><section className="panel"><h2>Demande gratuite par WhatsApp</h2><p className="muted">Envoie les informations du véhicule et de la pièce. Tu peux ajouter une photo ou un vocal dans la conversation. Les réponses des vendeurs reviennent sur WhatsApp.</p><ol className="steps"><li>Décrire le véhicule, la pièce et le quartier.</li><li>Ajouter une photo ou un message vocal si utile.</li><li>Recevoir les propositions dans la conversation WhatsApp.</li></ol><button className="button button-primary" onClick={() => setSubmitted(true)}>Simuler une demande</button>{submitted && <p className="notice">Simulation uniquement : aucun message WhatsApp réel n’a été envoyé.</p>}</section><section className="panel"><h2>Mes demandes</h2>{demoRequests.map((request) => <article className="request-card" key={request.id}><div className="card-line"><strong>{request.id}</strong><span className="badge badge-warn">{request.status}</span></div><h3>{request.part} · {request.car}</h3><p className="muted">{request.district} · demande fictive</p></article>)}</section></div>}
      {view === "seller" && <div className="columns"><section className="panel"><h2>Demande ciblée</h2><article className="request-card"><div className="card-line"><strong>DÉMO-031</strong><span className="badge badge-warn">Nouvelle</span></div><h3>Optique gauche · Toyota Corolla 2021</h3><p className="muted">Parcelles · Toyota / catégorie carrosserie · exemple fictif</p><p className="match-reason">Cette demande correspond à la spécialité déclarée du vendeur de démonstration.</p><button className="button button-primary" onClick={() => setResponded(true)}>{responded ? "Réponse enregistrée" : "Enregistrer la réponse"}</button>{responded && <p className="notice">Simulation : dans le parcours réel, le vendeur ouvre WhatsApp avec sa réponse préremplie et l’envoie au garage.</p>}</article></section><section className="panel"><h2>Profil vendeur</h2><p>Spécialités : Toyota, Nissan</p><p>Catégories : carrosserie, mécanique</p><p>Zone : Dakar</p><p className="muted">Dans la version connectée, ces critères déterminent le routage automatique.</p></section></div>}
    </main>
  </>;
}
