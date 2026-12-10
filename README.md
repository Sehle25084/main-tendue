# Main Tendue — Plateforme citoyenne de bénévolat en Mauritanie

Main Tendue met en relation des **organisateurs** d'initiatives citoyennes (nettoyage, plantation, solidarité…) et des **bénévoles** qui veulent agir près de chez eux.

**Stack :** React + Vite · Supabase (Auth, Postgres, RLS, Storage)

## Lancer le projet

```bash
npm install
npm run dev
```

Ouvrir http://localhost:5173

### Mode démo vs Supabase

- **Sans configuration**, l'app démarre en **mode démo** : un bandeau l'indique, et les données d'exemple restent dans le navigateur (localStorage). Deux comptes démo sont proposés sur la page de connexion, pour tester le parcours en moins d'une minute.
- **Avec Supabase :**
  1. Créer un projet sur https://supabase.com
  2. Ouvrir **SQL Editor**, coller puis exécuter [`supabase/schema.sql`](supabase/schema.sql)
  3. Copier `.env.example` vers `.env` et renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Project Settings → API).
     Seule la clé **anon** (publique) va dans le frontend. Ne jamais y mettre la clé `service_role`.
  4. (Facultatif pour la démo) Authentication → Providers → Email : désactiver « Confirm email » pour se connecter dès l'inscription.
  5. Relancer `npm run dev`. Le bandeau démo disparaît.

## Parcours à tester (jury)

1. Accueil → **Découvrir les initiatives** → choisir une initiative
2. **Participer** → connexion (« Entrer comme bénévole » en mode démo)
3. La participation apparaît dans **Profil** (statut *Inscrit* ou *En attente*, 0 point)
4. Se connecter comme **organisateur** → ouvrir l'initiative → **Accepter** / **Valider**
5. Le bénévole reçoit **+50 points** et le badge *Premier pas*, puis apparaît dans le **Classement**

## Modèle de données

| Table | Rôle |
|---|---|
| `profiles` | nom, photo, rôle (bénévole/organisateur), niveau de confiance 1-3, points |
| `initiatives` | titre, description, catégorie, image, lieu, date, max participants, mode d'inscription, photos de résultats |
| `registrations` | inscription unique `(initiative_id, user_id)`, statut `pending → confirmed → validated` ou `rejected` |
| `badges` / `user_badges` | badges débloqués selon le nombre de participations validées |

**Règles métier côté base** (fonctions `security definer`) :
- `join_initiative` : refuse les doublons, respecte la capacité (verrou sur la ligne), applique le mode automatique ou avec approbation.
- `review_registration` : réservé à l'organisateur. *approve* / *reject* / *validate*. Les points (+50) et les badges ne sont attribués **qu'à la validation**, jamais à l'inscription.
- Confiance organisateur : 1 Nouveau → 2 Vérifié (3+ participations validées) → 3 De confiance (10+).

**RLS :** lecture publique des initiatives, profils et badges. Seuls les organisateurs créent des initiatives. Les inscriptions ne sont visibles que par le bénévole concerné et l'organisateur. Aucune écriture directe sur `registrations`, ni sur les colonnes `points` / `trust_level` / `participants_count` (privilèges par colonne). Upload d'images limité au dossier de l'utilisateur dans le bucket `images`.
