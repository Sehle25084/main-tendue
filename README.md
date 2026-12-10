# Main Tendue — Plateforme citoyenne de bénévolat en Mauritanie

Main Tendue permet à chacun de **lancer des initiatives citoyennes** (nettoyage, plantation, solidarité…) et de **participer à celles des autres**, avec un seul compte.

**Stack :** React + Vite · Supabase (Auth, Postgres, RLS, Storage)

## Lancer le projet

```bash
npm install
npm run dev
```

Ouvrir http://localhost:5173

### Mode démo vs Supabase

- **Par défaut**, l'app se connecte au projet Supabase public de Main Tendue (URL et clé *anon* dans `src/lib/api.js`, protégées par RLS).
- **Hors ligne**, `VITE_DEMO=1 npm run dev` lance le **mode démo** : un bandeau l'indique, et les données d'exemple restent dans le navigateur (localStorage). Deux comptes démo sont proposés sur la page de connexion.
- **Avec Supabase :**
  1. Créer un projet sur https://supabase.com
  2. Ouvrir **SQL Editor**, coller puis exécuter [`supabase/schema.sql`](supabase/schema.sql)
  3. Pour utiliser un autre projet : copier `.env.example` vers `.env` et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Project Settings → API).
     Seule la clé **anon** (publique) va dans le frontend. Ne jamais y mettre la clé `service_role`.
  4. (Facultatif pour la démo) Authentication → Providers → Email : désactiver « Confirm email » pour se connecter dès l'inscription.
  5. Relancer `npm run dev`.

## Déploiement (Vercel)

1. Importer le dépôt GitHub dans Vercel (préréglage **Vite** ; `vercel.json` gère les routes de l’application).
2. Aucune variable n’est nécessaire (configuration publique intégrée). Pour un autre projet : `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (clé publique *anon* uniquement, jamais `service_role`).
3. Chaque push sur `main` redéploie automatiquement le site.

## Parcours à tester (jury)

1. Accueil → **Découvrir les initiatives** → choisir une initiative
2. **Participer** → créer un compte (ou « Entrer comme participant » en mode démo)
3. La participation apparaît dans **Profil** (statut *Inscrit* ou *En attente*, 0 point)
4. Le même compte peut **Créer** sa propre initiative
5. Le créateur d'une initiative ouvre sa page → **Accepter** / **Valider** les participants
6. Le participant validé reçoit **+50 points** et le badge *Premier pas*, puis apparaît dans le **Classement**

Les initiatives publiées par « Compte démo · Main Tendue » sont des exemples, signalés comme tels dans leur description (`scripts/seed-demo.mjs`). Les membres « · exemple » du classement viennent de `scripts/seed-demo-members.mjs`. Les actions terminées avec photos avant / après (photos d’illustration Pexels) viennent de `scripts/seed-demo-results.mjs`.

## Modèle de données

| Table | Rôle |
|---|---|
| `profiles` | nom, photo, niveau de confiance 1-3 (en tant que créateur), points |
| `initiatives` | titre, description, catégorie, image, lieu, date, max participants, mode d'inscription, photos de résultats |
| `registrations` | inscription unique `(initiative_id, user_id)`, statut `pending → confirmed → validated` ou `rejected` |
| `badges` / `user_badges` | badges débloqués selon le nombre de participations validées |

**Règles métier côté base** (fonctions `security definer`) :
- `join_initiative` : refuse les doublons, respecte la capacité (verrou sur la ligne), applique le mode automatique ou avec approbation.
- `review_registration` : réservé au créateur de l'initiative. *approve* / *reject* / *validate*. Les points (+50) et les badges ne sont attribués **qu'à la validation**, jamais à l'inscription.
- Confiance du créateur : 1 Nouveau → 2 Vérifié (3+ participations validées) → 3 De confiance (10+).

**RLS :** lecture publique des initiatives, profils et badges. Tout membre connecté peut publier (en son nom) et rejoindre les initiatives des autres, mais pas les siennes. Les inscriptions ne sont visibles que par le participant concerné et le créateur. Aucune écriture directe sur `registrations`, ni sur les colonnes `points` / `trust_level` / `participants_count` (privilèges par colonne). Upload d'images limité au dossier de l'utilisateur dans le bucket `images`.
