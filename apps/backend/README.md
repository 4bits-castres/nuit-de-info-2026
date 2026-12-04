# Surf Spots Backend

API REST de collecte de données sur les spots de surf : lieux, fréquentation
et sessions de baignade. Le projet suit une architecture en couches
(`routes → validation → services → repositories → Drizzle/PostgreSQL`) avec une
couverture de tests de **100 %**.

## Stack

- **Node.js 22+** / TypeScript (ESM)
- **Express 5**
- **Zod 4** pour la validation et la normalisation des entrées
- **Drizzle ORM** + **PostgreSQL 17**
- **Vitest 5** + **Supertest** + **PGlite** (PostgreSQL réel en WASM pour les tests)

## Fonctionnalités

- CRUD complet sur les **spots** et les **prélèvements**
- Validation stricte des payloads (champs inconnus refusés)
- Normalisation des libellés (espaces) et des heures (`HH:MM` → `HH:MM:SS`)
- Calcul serveur de la durée de baignade (jamais fournie par le client)
- Pagination, filtres et recherche insensible à la casse
- Erreurs HTTP normalisées, gestion des contraintes PostgreSQL
- Migrations SQL versionnées
- Tests unitaires, d'intégration HTTP et de repositories sur une vraie base
  PostgreSQL (PGlite), sans Docker

## Modèle de données

### `spots`

| Colonne                            | Type            | Contraintes                        |
| ---------------------------------- | --------------- | ---------------------------------- |
| `id`                               | `uuid`          | PK, `gen_random_uuid()`            |
| `lieu`                             | `varchar(200)`  | requis, unique insensible à la casse |
| `nb_baigneurs`                     | `integer`       | requis, défaut `0`, `>= 0`         |
| `nb_praticants_activites_nautiques`| `integer`       | requis, défaut `0`, `>= 0`         |
| `nb_bateaux_peche`                 | `integer`       | requis, défaut `0`, `>= 0`         |
| `nb_bateaux_loisir`                | `integer`       | requis, défaut `0`, `>= 0`         |
| `nb_bateaux_voile`                 | `integer`       | requis, défaut `0`, `>= 0`         |
| `created_at` / `updated_at`        | `timestamptz`   | requis, défaut `now()`             |

L'unicité du lieu repose sur un index unique `lower(lieu)` : `La Torche` et
`la torche` sont donc considérés comme le même spot.

### `prelevements`

| Colonne                 | Type           | Contraintes                              |
| ----------------------- | -------------- | ---------------------------------------- |
| `id`                    | `uuid`         | PK, `gen_random_uuid()`                  |
| `ville`                 | `varchar(120)` | requis                                   |
| `spot_id`               | `uuid`         | FK → `spots.id`, `ON DELETE RESTRICT`    |
| `surfeur`               | `varchar(120)` | requis                                   |
| `date_prelevement`      | `date`         | requis (date réelle du calendrier)       |
| `heure_debut_baignade`  | `time(0)`      | requis                                   |
| `heure_fin_baignade`    | `time(0)`      | requis, `> heure_debut_baignade`         |
| `duree_baignade`        | `integer`      | requis, `> 0`, calculé par l'API (minutes) |
| `created_at` / `updated_at` | `timestamptz` | requis, défaut `now()`                |

Index : `spot_id`, `date_prelevement`, `lower(ville)`, `lower(surfeur)`.

> Les compteurs d'un spot représentent la dernière observation connue. Pour
> conserver un historique de fréquentation, une table d'observations horodatées
> pourra être ajoutée ultérieurement sans casser l'API actuelle.

## Démarrage rapide

Prérequis : Node.js 22+, npm et Docker (ou un PostgreSQL accessible).

```bash
# 1. Dépendances
npm install

# 2. Base PostgreSQL locale
docker compose up -d

# 3. Configuration
cp .env.example .env          # PowerShell : Copy-Item .env.example .env

# 4. Migrations
npm run db:migrate

# 5. Développement
npm run dev
```

L'API écoute par défaut sur `http://localhost:3000`. Vérification :

```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

### Variables d'environnement

| Variable       | Défaut                  | Description                                  |
| -------------- | ----------------------- | -------------------------------------------- |
| `NODE_ENV`     | `development`           | `development`, `test` ou `production`        |
| `PORT`         | `3000`                  | Port HTTP (1–65535)                          |
| `DATABASE_URL` | — (requis)              | URL PostgreSQL `postgres://…`                |

La configuration est validée au démarrage par Zod : l'application échoue
immédiatement (`fail fast`) si une variable est absente ou invalide.

## API

Base URL : `/api`. Toutes les réponses sont en JSON.

### Spots

| Méthode  | Route             | Description                          |
| -------- | ----------------- | ------------------------------------ |
| `GET`    | `/api/spots`      | Liste paginée + `search`             |
| `POST`   | `/api/spots`      | Création                             |
| `GET`    | `/api/spots/:id`  | Détail                               |
| `PATCH`  | `/api/spots/:id`  | Mise à jour partielle                |
| `DELETE` | `/api/spots/:id`  | Suppression (refusée si référencé)   |

Paramètres de liste : `page` (≥ 1, défaut 1), `limit` (1–100, défaut 20),
`search` (recherche partielle sur le lieu, insensible à la casse).

```http
POST /api/spots
Content-Type: application/json

{
  "lieu": "La Torche",
  "nbBaigneurs": 42,
  "nbPraticantsActivitesNautiques": 12,
  "nbBateauxPeche": 3,
  "nbBateauxLoisir": 7,
  "nbBateauxVoile": 2
}
```

Seul `lieu` est obligatoire ; les compteurs valent `0` par défaut.

### Prélèvements

| Méthode  | Route                    | Description                |
| -------- | ------------------------ | -------------------------- |
| `GET`    | `/api/prelevements`      | Liste paginée + filtres    |
| `POST`   | `/api/prelevements`      | Création                   |
| `GET`    | `/api/prelevements/:id`  | Détail avec le spot associé |
| `PATCH`  | `/api/prelevements/:id`  | Mise à jour partielle      |
| `DELETE` | `/api/prelevements/:id`  | Suppression                |

Filtres de liste : `ville`, `surfeur` (recherche partielle insensible à la
casse), `spotId`, `dateFrom`, `dateTo` (`AAAA-MM-JJ`), `page`, `limit`.

```http
POST /api/prelevements
Content-Type: application/json

{
  "ville": "La Rochelle",
  "spotId": "0f8fad5b-d9cb-469f-a165-70867728950e",
  "surfeur": "Alice",
  "datePrelevement": "2026-01-15",
  "heureDebutBaignade": "08:30",
  "heureFinBaignade": "10:00"
}
```

```json
{
  "data": {
    "id": "…",
    "ville": "La Rochelle",
    "spotId": "0f8fad5b-d9cb-469f-a165-70867728950e",
    "surfeur": "Alice",
    "datePrelevement": "2026-01-15",
    "heureDebutBaignade": "08:30:00",
    "heureFinBaignade": "10:00:00",
    "dureeBaignade": 90,
    "spot": { "id": "…", "lieu": "La Torche", "…": "…" }
  }
}
```

`dureeBaignade` est calculée en minutes à partir des heures de début et de fin.
Elle n'est pas acceptée en entrée : toute incohérence est impossible.

### Réponses de liste

```json
{
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

Une création renvoie `201` avec `{ "data": … }`. Une suppression réussie renvoie
`204` sans corps.

### Erreurs

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Les données fournies sont invalides",
    "details": [
      { "path": "ville", "code": "too_small", "message": "La ville est requise" }
    ]
  }
}
```

| Code                | Statut | Cas                                             |
| ------------------- | ------ | ----------------------------------------------- |
| `VALIDATION_ERROR`  | 400    | Payload, paramètres ou query invalides          |
| `BAD_REQUEST`       | 400    | JSON invalide, plage horaire incohérente        |
| `NOT_FOUND`         | 404    | Ressource ou route inconnue                     |
| `CONFLICT`          | 409    | Lieu déjà utilisé, ressource encore référencée  |
| `PAYLOAD_TOO_LARGE` | 413    | Corps > 100 Ko                                  |
| `INTERNAL_ERROR`    | 500    | Erreur inattendue (détails non exposés)         |

## Règles métier

- L'heure de fin doit être **strictement postérieure** à l'heure de début.
- La durée est **recalculée** à chaque création/mise à jour concernant les
  heures ; une mise à jour partielle utilise les heures existantes.
- Un spot ne peut pas être supprimé s'il possède des prélèvements (`409`).
- Un prélèvement ne peut pas référencer un spot inexistant (`404`).
- Les libellés sont normalisés : espaces en début/fin supprimés, espaces
  multiples fusionnés.
- Les dates doivent exister réellement (le `30 février` est refusé).
- Les champs inconnus sont refusés (`400`) pour éviter les fautes de frappe.
- La pagination est plafonnée à 100 éléments par page.

## Architecture

```text
src/
├─ app.ts                  # Assemblage Express (routes, erreurs)
├─ index.ts                # Bootstrap HTTP + arrêt propre
├─ container.ts            # Injection des repositories/services
├─ config/env.ts           # Validation Zod des variables d'environnement
├─ db/
│  ├─ schema.ts            # Tables, contraintes, index, relations Drizzle
│  ├─ client.ts            # Pool PostgreSQL + instance Drizzle
│  └─ migrate.ts           # Application des migrations (CLI)
├─ http/
│  ├─ validate.ts          # Middleware de validation Zod
│  └─ error-handler.ts     # Mapping erreurs → réponses HTTP
├─ shared/
│  ├─ errors.ts            # AppError et sous-classes
│  ├─ validation.ts        # Schémas communs (UUID, dates, heures, pagination)
│  └─ http.ts              # Accès typé aux données validées
├─ modules/
│  ├─ spots/
│  │  ├─ spots.schema.ts
│  │  ├─ spots.repository.ts
│  │  ├─ spots.service.ts
│  │  └─ spots.routes.ts
│  └─ prelevements/
│     ├─ prelevements.schema.ts
│     ├─ prelevements.repository.ts
│     ├─ prelevements.service.ts
│     └─ prelevements.routes.ts
└─ types/express.d.ts      # Augmentation de Request (données validées)

tests/
├─ unit/                   # Schémas, utilitaires, erreurs, services
├─ integration/            # HTTP + repositories sur PGlite
└─ helpers/                # Contexte de test (migrations + app)

drizzle/                   # Migration SQL générée + métadonnées
```

Chaque module sépare les responsabilités :

- **schema** : contrat d'entrée Zod (validation + normalisation) ;
- **repository** : accès SQL via Drizzle, aucune règle métier ;
- **service** : règles métier, calcul de durée, conflits, 404 ;
- **routes** : câblage HTTP, validation, statuts.

## Tests et couverture

```bash
npm test              # 152 tests
npm run test:coverage # rapport + seuils à 100 %
npm run check         # typecheck + couverture
```

Résultat mesuré sur `src/` :

| Statements | Branches | Functions | Lines |
| ---------- | -------- | --------- | ----- |
| **100 %**  | **100 %**| **100 %** | **100 %** |

Les tests d'intégration démarrent une base **PGlite** (PostgreSQL compilé en
WASM), appliquent les **migrations Drizzle réelles**, puis exercent l'API
complète avec Supertest. Aucun service externe n'est requis.

Les fichiers de bootstrap (`src/index.ts`) et le script CLI
(`src/db/migrate.ts`) sont exclus de la couverture : ils ne contiennent que du
câblage d'exécution. Tous les autres fichiers sont couverts à 100 %.

## Scripts

| Commande               | Description                                   |
| ---------------------- | --------------------------------------------- |
| `npm run dev`          | Serveur en mode watch (tsx)                   |
| `npm run build`        | Compilation TypeScript vers `dist/`           |
| `npm start`            | Exécution du build de production              |
| `npm run typecheck`    | Vérification TypeScript sans émission         |
| `npm test`             | Tests unitaires + intégration                 |
| `npm run test:coverage`| Tests + rapport de couverture (seuils 100 %)  |
| `npm run check`        | Typecheck + couverture                        |
| `npm run db:generate`  | Génère une migration après modification du schéma |
| `npm run db:migrate`   | Applique les migrations                       |
| `npm run db:push`      | Pousse le schéma sans migration (développement) |
| `npm run db:studio`    | Ouvre Drizzle Studio                          |

## Choix techniques

- **Durée dérivée** : `duree_baignade` est persistée pour les requêtes et
  agrégations, mais toujours calculée côté serveur. La base ajoute une
  contrainte `> 0` et `fin > début` comme filet de sécurité.
- **Unicité insensible à la casse** : garantie par un index unique sur
  `lower(lieu)`, pas seulement par une vérification applicative (protection
  contre les courses concurrentes).
- **Suppression restreinte** : la FK `ON DELETE RESTRICT` empêche de perdre des
  prélèvements ; l'erreur PostgreSQL est traduite en `409`.
- **Base réelle en test** : PGlite valide les types PostgreSQL, les contraintes,
  les index et les migrations, contrairement à un mock.
- **Pas d'authentification** dans ce périmètre : à ajouter avant une exposition
  publique (JWT/session, rate limiting, CORS restreint, journalisation).
