import Link from "next/link";
import { signInAction } from "@/app/actions";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const { message } = await searchParams;
  return <><header className="simple-header"><Link className="wordmark" href="/">Pièce<span>Directe</span></Link></header><main className="auth-wrap"><div className="eyebrow">Accès professionnel</div><section className="panel"><h1>Connexion</h1><p className="muted">Retrouve tes demandes et les réponses des vendeurs.</p>{message && <div className="alert">{message}</div>}<form action={signInAction} className="auth-form"><label>Adresse e-mail<input type="email" name="email" required autoComplete="email" /></label><label>Mot de passe<input type="password" name="password" required autoComplete="current-password" /></label><button className="button button-primary">Se connecter</button></form><p className="auth-links">Pas encore de compte ? <Link href="/inscription">Créer un compte professionnel</Link></p></section></main></>;
}
