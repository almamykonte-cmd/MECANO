import Link from "next/link";
import { signOutAction } from "@/app/actions";
import type { Profile } from "@/lib/types";

export function SiteHeader({ profile }: { profile: Profile }) {
  const home = profile.role === "admin" ? "/admin" : profile.role === "seller" ? "/vendeur" : "/garage";
  return <header className="topbar">
    <Link className="wordmark" href={home}>Pièce<span>Directe</span></Link>
    <nav className="main-nav" aria-label="Navigation principale">
      {profile.role === "garage" && <Link href="/garage">Mes demandes</Link>}
      {profile.role === "seller" && <Link href="/vendeur">Demandes reçues</Link>}
      {profile.role === "admin" && <Link href="/admin">Administration</Link>}
    </nav>
    <div className="account"><span>{profile.display_name}</span><form action={signOutAction}><button className="link-button">Déconnexion</button></form></div>
  </header>;
}
