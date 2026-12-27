"use client";

import { useState, type FormEvent } from "react";

export function GarageWhatsAppRequest({ whatsappNumber }: { whatsappNumber: string }) {
  const [vehicle, setVehicle] = useState("");
  const [year, setYear] = useState("");
  const [part, setPart] = useState("");
  const [reference, setReference] = useState("");
  const [district, setDistrict] = useState("");
  const [condition, setCondition] = useState("Ouvert");
  const [error, setError] = useState("");

  function openWhatsApp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!whatsappNumber) {
      setError("Le numéro WhatsApp de Pièce Directe n’est pas configuré.");
      return;
    }
    if (!vehicle.trim() || !part.trim()) {
      setError("Indique au moins le véhicule et la pièce recherchée.");
      return;
    }

    const message = [
      "Bonjour Pièce Directe, je cherche une pièce.",
      `Véhicule : ${vehicle.trim()}${year ? ` · ${year}` : ""}`,
      `Pièce recherchée : ${part.trim()}`,
      reference.trim() ? `Référence : ${reference.trim()}` : "",
      `État / origine souhaité(e) : ${condition}`,
      district.trim() ? `Quartier : ${district.trim()}` : "",
      "Je peux ajouter une photo ou un message vocal si besoin.",
    ].filter(Boolean).join("\n");

    window.location.assign(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`);
  }

  return <form className="whatsapp-request-form" onSubmit={openWhatsApp}>
    <label>Véhicule *<input name="vehicle" value={vehicle} onChange={(event) => setVehicle(event.target.value)} placeholder="Ex. Toyota Corolla" autoComplete="off" maxLength={120} required /></label>
    <label>Année, si tu la connais<input name="year" type="number" min="1950" max="2100" value={year} onChange={(event) => setYear(event.target.value)} placeholder="Ex. 2021" inputMode="numeric" /></label>
    <label className="full">Pièce recherchée *<input name="part" value={part} onChange={(event) => setPart(event.target.value)} placeholder="Ex. phare avant gauche" autoComplete="off" maxLength={160} required /></label>
    <label>Référence, si tu l’as<input name="reference" value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Facultatif" autoComplete="off" maxLength={100} /></label>
    <label>État souhaité<select name="condition" value={condition} onChange={(event) => setCondition(event.target.value)}><option>Ouvert</option><option>Neuve d’origine</option><option>OEM</option><option>Occasion</option><option>Équivalent</option></select></label>
    <label className="full">Ton quartier<input name="district" value={district} onChange={(event) => setDistrict(event.target.value)} placeholder="Ex. Parcelles Assainies" autoComplete="address-level3" maxLength={100} /></label>
    <button className="button button-primary whatsapp-submit full" type="submit" disabled={!whatsappNumber}>Continuer dans WhatsApp <span aria-hidden="true">↗</span></button>
    {!whatsappNumber && <p className="form-error full">Le numéro WhatsApp de Pièce Directe doit être configuré avant l’envoi.</p>}
    {error && <p className="form-error full" role="alert">{error}</p>}
  </form>;
}
