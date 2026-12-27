import type { MatchCandidate, SellerProfile } from "@/lib/types";

const normalize = (value: string) => value.trim().toLocaleLowerCase("fr");

export function rankSellers(
  sellers: SellerProfile[],
  request: { make: string; category: string; district: string; origin?: string | null },
  limit = 5,
): MatchCandidate[] {
  const make = normalize(request.make);
  const category = normalize(request.category);
  const district = normalize(request.district);
  const origin = request.origin ? normalize(request.origin) : "";

  return sellers
    .filter((seller) => seller.active)
    .map((seller) => {
      const makes = seller.makes.map(normalize);
      const origins = seller.origins.map(normalize);
      const categories = seller.categories.map(normalize);
      const zones = seller.zones.map(normalize);
      const makeMatch = makes.includes(make);
      const originMatch = Boolean(origin) && origins.includes(origin);
      const categoryMatch = categories.includes(category) || categories.includes("toutes");
      const zoneMatch = zones.includes(district) || zones.includes("dakar") || zones.includes("toutes");
      const anyMake = makes.includes("toutes");
      if ((!makeMatch && !originMatch && !anyMake) || !categoryMatch) return null;

      const score = (makeMatch ? 4 : 2) + (categoryMatch ? 3 : 0) + (zoneMatch ? 1 : 0);
      const reason = [
        makeMatch || anyMake ? `spécialité ${request.make}` : `origine ${request.origin}`,
        `pièce ${request.category}`,
        zoneMatch ? `zone ${request.district}` : "peut rechercher ou expédier",
      ].join(" · ");
      return { ...seller, score, reason };
    })
    .filter((candidate): candidate is MatchCandidate => candidate !== null)
    .sort((a, b) => b.score - a.score || a.display_name.localeCompare(b.display_name, "fr"))
    .slice(0, limit);
}
