const labels: Record<string, string> = {
  needs_info: "À compléter", needs_admin: "À orienter", routed: "Envoyée aux vendeurs",
  offers_received: "Réponses reçues", selected: "Choix en cours", closed: "Clôturée", cancelled: "Annulée",
  sent: "À traiter", viewed: "Consultée", searching: "Recherche en cours", responded: "Réponse envoyée",
  declined: "Déclinée", expired: "Expirée", in_stock: "En stock", colleague: "Via un collègue",
  unavailable: "Introuvable", found: "Pièce trouvée", no_result: "Aucun résultat", price: "Prix", delay: "Délai",
  compatibility: "Compatibilité", unknown: "Non renseigné",
  active: "Actif", inactive: "Suspendu",
};

export function StatusBadge({ value }: { value: string }) {
  const needsAttention = ["needs_info", "needs_admin", "sent", "searching"].includes(value);
  return <span className={`badge ${needsAttention ? "badge-warn" : "badge-ok"}`}>{labels[value] ?? value}</span>;
}

export function formatFcfa(value: number | null) {
  if (value === null) return "À confirmer";
  return `${new Intl.NumberFormat("fr-FR").format(value)} FCFA`;
}
