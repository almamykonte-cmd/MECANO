import Link from "next/link";
import { signOutAction } from "@/app/actions";

export default function SuspendedAccountPage() {
  return <><header className="simple-header"><Link className="wordmark" href="/">Pièce<span>Directe</span></Link></header><main className="auth-wrap"><section className="panel"><div className="eyebrow">Accès suspendu</div><h1>Contacte l’administration</h1><p className="muted">L’accès de ton organisation est suspendu. Contacte l’équipe de la plateforme pour en savoir plus.</p><form action={signOutAction} className="section-gap"><button className="button button-secondary">Se déconnecter</button></form></section></main></>;
}
