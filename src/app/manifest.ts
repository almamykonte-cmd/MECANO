import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pièce Directe",
    short_name: "Pièce Directe",
    description: "Demandes de pièces automobiles pour garages et vendeurs à Dakar.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f8f5",
    theme_color: "#176b45",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
