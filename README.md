# Pièce Directe — MVP

Application B2B mobile-first pour les demandes de pièces automobiles entre garages et vendeurs à Dakar.

## État actuel

- Parcours garage, vendeur et admin en Next.js.
- Avec Supabase configuré : comptes, demandes, routage automatique vers jusqu’à cinq vendeurs correspondants, réponses des vendeurs et traitement manuel des exceptions.
- Sans variables Supabase : aperçu interactif avec données fictives clairement signalées. L’aperçu n’enregistre rien et n’envoie aucun message.
- Les sollicitations des vendeurs et l’envoi de leurs propositions aux garages restent manuels dans WhatsApp pendant le pilote. Paiement, livraison et synchronisation de stock ne sont pas inclus.

## Parcours WhatsApp des garages

Les garages déposent gratuitement leurs demandes via WhatsApp, sans création de compte ni e-mail. L’accueil permet de préparer un message à partir du véhicule, de la pièce, de l’état souhaité et du quartier. Le garage relit le message et le confirme dans WhatsApp; une photo ou un vocal peut être joint dans la conversation. Renseigner `NEXT_PUBLIC_WHATSAPP_NUMBER` au format international sans ponctuation dans `.env.local` et dans Vercel.

Les vendeurs voient les demandes qui leur sont adressées, enregistrent une proposition dans leur espace, puis ouvrent WhatsApp avec un message prérempli pour l’envoyer au garage. L’envoi final reste manuel. Le lien WhatsApp n’enregistre pas à lui seul la demande dans Supabase; l’import automatique et le renvoi automatique des réponses nécessitent une connexion à la WhatsApp Business Platform et des webhooks Meta.

## Mise à jour de l’interface

Cette mise à jour réutilise les comptes, les tables et le stockage Supabase existants; elle ne demande aucune migration SQL. Les photos du parcours connecté sont limitées à 6 Mo et conservées dans le bucket privé `request-photos`. La limite des Server Actions est réglée à 7 Mo pour permettre leur transmission, avec la validation de taille et de type conservée côté serveur.

## Prérequis

- Node.js 20.9 ou plus récent.
- pnpm.
- Un projet Supabase.

## Configuration

1. Créer un projet Supabase.
2. Dans le SQL Editor, exécuter `supabase/migrations/202612260001_initial_schema.sql`.
   Pour un projet déjà initialisé, exécuter aussi les migrations plus récentes dans `supabase/migrations/` dans l’ordre; elles ajoutent notamment les droits SQL nécessaires aux comptes authentifiés, en complément de RLS.
3. Copier `.env.example` vers `.env.local` et renseigner l’URL du projet, la clé publishable et l’URL du site.
4. Installer puis lancer :

   ```powershell
   pnpm install
   pnpm dev
   ```

5. Ouvrir `http://localhost:3000` et créer un compte vendeur, puis renseigner ses spécialités. Le garage utilise le bouton WhatsApp une fois le numéro officiel configuré.

L’espace admin n’est pas affiché sur la page publique ni dans l’aperçu de démonstration. Pour créer une entrée discrète vers l’administration, renseigner `ADMIN_ENTRY_PATH` avec un slug aléatoire de 32 à 128 caractères URL-safe (sans `/`), puis redémarrer ou redéployer l’application. En production, ajouter cette variable dans les paramètres Vercel avant le déploiement et communiquer l’URL obtenue uniquement à l’administrateur. L’entrée discrète ne remplace pas la connexion : `/admin` et toute action d’administration restent protégés par le rôle admin.

Pour la production, remplacer `NEXT_PUBLIC_SITE_URL` par l’URL HTTPS publiée et ajouter cette URL dans les redirections autorisées de Supabase Auth. L’aperçu de démonstration est désactivé en production si les variables Supabase manquent.

Les comptes utilisent l’authentification e-mail/mot de passe de Supabase; le téléphone sert aux échanges professionnels. Si la confirmation e-mail est activée, définir dans le modèle « Confirm signup » de Supabase un lien vers `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/`, puis autoriser l’URL du site dans les redirections Auth.

## Créer le premier compte administrateur

Créer un compte normal, retrouver son UUID dans Supabase Auth, puis exécuter dans le SQL Editor :

```sql
update public.profiles
set role = 'admin'
where id = 'UUID_DU_COMPTE';
```

Se déconnecter puis se reconnecter. Le rôle admin n’est pas proposé dans le formulaire d’inscription.

## Sécurité

- Les tables utilisent Row Level Security.
- Les photos sont stockées dans un bucket privé, limité aux formats JPEG, PNG et WebP, taille maximale 6 Mo.
- Ne pas ajouter de clé de service Supabase au dépôt ou au navigateur.
- Les annonces de l’aperçu sont fictives; les données connectées proviennent uniquement du projet Supabase configuré.
