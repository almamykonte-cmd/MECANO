import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pièce Directe — Demandes de pièces auto",
  description: "Service professionnel de recherche de pièces automobiles à Dakar.",
  applicationName: "Pièce Directe",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
