# OceanMind — Chaque session compte pour la qualité de l'eau

> **Nuit de l'Info 2026** · Équipe **couldn't find a name!** · Prototype citoyen pour **Surfrider Foundation Europe**

OceanMind permet aux surfeurs et pratiquants nautiques de consulter les prévisions marines avant leur session, puis de transformer en 30 secondes un récit libre en données environnementales propres et exploitables grâce à **DocAgent** (architecture multi-agents propulsée par Gemini (`gemini-3.5-flash-lite`).

L'objectif pour **Surfrider Foundation Europe** : démontrer la fréquentation réelle du littoral **toute l'année** (et non uniquement l'été, seule période aujourd'hui obligatoire pour le suivi européen des eaux de baignade) et collecter des signalements fiables (produits utilisés, fréquentation, bateaux, pollutions visibles).

---

## Aperçu & Captures d'écran

| Écran | Description | Capture |
| --- | --- | --- |
| `/` Accueil & Prévisions | Sélecteur de 8 spots français + prévisions houle/vent Open-Meteo | `<!-- TODO: ajouter screenshot accueil -->` |
| `/session/new` DocAgent | Saisie libre / import `.txt`, diff interactif, alertes & fiche structurée | `<!-- TODO: ajouter screenshot docagent -->` |
| `/history` Historique | Sessions enregistrées, calcul de durée et statistiques personnelles | `<!-- TODO: ajouter screenshot historique -->` |
| `/dashboard` Surfrider | Carte Leaflet, graphiques Recharts mensuels et export CSV global | `<!-- TODO: ajouter screenshot dashboard -->` |

---

## Architecture globale

```mermaid
flowchart LR
    U[Surfeur / Mobile] --> UI[Next.js App Router UI]
    UI -->|GET prévisions| OM[Open-Meteo Marine & Weather API]
    UI -->|POST /api/docagent| API[API Route DocAgent]
    UI -->|POST /api/docagent/chat| CHAT[API Route Chat]
    API --> A1[1. Agent Analyseur]
    A1 -->|SessionSchema JSON| A2[2. Agent Vérificateur]
    API --> A3[3. Agent Correcteur]
    A2 --> DET[Contrôles déterministes]
    A3 --> UI
    DET --> UI
    UI -->|POST /api/sessions| DB[(Supabase Postgres\nou fallback seed JSON)]
```

---

## Flux multi-agents DocAgent & « Light RAG »

1. **Analyseur (`analyze`)** : convertit le texte libre (ou fichier `.txt`) en objet JSON strict validé par `SessionSchema` (Zod). Résout les dates relatives (`"hier"`, `"yesterday"`) à partir de la date courante et normalise les horaires au format `HH:MM`.
2. **Vérificateur (`verify`)** & **Correcteur (`correct`)** *(exécutés en parallèle via `Promise.all`)* :
   - **Vérificateur** détecte les champs manquants (`missing`), les contradictions sémantiques (`contradiction`, ex. « eau propre » + « bouteille plastique ») et les valeurs incohérentes (`invalid`).
   - **Correcteur** corrige l'orthographe et la grammaire tout en générant un diff atomique (`before` / `after` / `reason`) que l'utilisateur accepte ou refuse changement par changement.
3. **Contrôles déterministes** (`app/api/docagent/route.ts`) : vérification algorithmique systématique côté serveur (`end_time > start_time`, présence de `spot` et `date`) — on ne fait jamais confiance au LLM seul pour la logique stricte.
4. **Assistant conversationnel** (`POST /api/docagent/chat`) : permet de poser des questions (`"Qu'est-ce qui manque ?"`), raccourcir, résumer ou traduire le récit tout en conservant la langue de l'utilisateur.

### Approche « Light RAG »
Plutôt qu'une base vectorielle lourde surdimensionnée pour un hackathon, un **glossaire métier Surfrider** (`SURFRIDER_GLOSSARY` dans `lib/agents/index.ts`) est injecté directement dans les prompts système de l'Analyseur et du Vérificateur. Il fournit les définitions exactes des 9 catégories de produits chimiques/cosmétiques (`PRODUCTS`), des exemples normalisés de pollutions visibles et les règles d'interprétation des effectifs (`swimmers` vs `nautical_users`).

---

## Stack technique & justifications

| Choix | Raison |
| --- | --- |
| **Next.js (App Router) + TypeScript** | Full-stack unifié (UI React + API Routes sécurisées côté serveur), déploiement immédiat sur Vercel. |
| **Tailwind CSS** | Prototypage rapide, responsive mobile-first et thème océan cohérent. |
| **Google Gemini (`gemini-3.5-flash-lite`)** | Offre gratuite rapide, sortie JSON native (`responseMimeType: "application/json"`). |
| **Zod** | Validation stricte de toutes les réponses LLM avec une tentative de réessai automatique en cas d'écart de schéma. |
| **Supabase (Postgres)** | Base relationnelle gratuite avec RLS, doublée d'un fallback mémoire sur `data/seed-sessions.json` pour garantir une démo fonctionnelle même sans configuration. |
| **Open-Meteo Marine & Weather** | API météo marine 100 % gratuite, sans clé API ni quota bloquant. |
| **Leaflet + `react-leaflet`** | Cartographie OpenStreetMap gratuite chargée uniquement côté client (`ssr: false`). |
| **Recharts** | Graphiques React déclaratifs pour l'exposition mensuelle, les pollutions et les produits. |

---

## Lancer le projet en local

### 1. Variables d'environnement
Copier `.env.example` vers `.env.local` :

```bash
cp .env.example .env.local
```

Variables disponibles :
- `GEMINI_API_KEY` : clé API Google AI Studio (requise pour DocAgent et le chat).
- `NEXT_PUBLIC_SUPABASE_URL` : URL de votre projet Supabase (optionnelle : sans elle, OceanMind utilise les 20 sessions de démonstration en mémoire).
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` : clé publique anonyme Supabase (optionnelle).

### 2. Base de données Supabase (optionnel)
Si vous connectez Supabase, exécutez le script SQL fourni dans [supabase/schema.sql](supabase/schema.sql) depuis le SQL Editor de Supabase.

### 3. Installation et démarrage

```bash
npm install
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

---

## Intégration dans le projet Surfrider

- **Contrat JSON stable** (`lib/schema.ts`) : les sessions produites par DocAgent respectent directement les champs terrain attendus par Surfrider (fréquentation, types d'embarcations, liste fermée de produits cosmétiques/chimiques, pollutions visibles).
- **Double entrée sans friction** : le mode « Décrire ma session » réduit l'abandon des pratiquants sur mobile, tandis que le « Formulaire classique » reste disponible à tout moment.
- **Interopérabilité** : exports client en **CSV** (compatible tableurs / SIG / bases Surfrider) et **Markdown** (rapports lisibles avec points de vigilance).

---

## Services gratuits utilisés

- Google AI Studio (`gemini-3.5-flash-lite`, offre gratuite)
- Open-Meteo Marine & Forecast API (sans clé)
- OpenStreetMap tiles (via Leaflet)
- Supabase (offre gratuite) & Vercel (hébergement gratuit)

---

## Choix de simplification, limites & prochaines étapes

- **Synthèse structurée déterministe** : la carte « Synthèse structurée » est calculée instantanément depuis la fiche éditable et les alertes afin d'économiser le quota gratuit Gemini et de refléter en temps réel les corrections manuelles de l'utilisateur.
- **Fallback mémoire** : lorsque les variables Supabase sont vides, les nouvelles sessions sont stockées en mémoire vive sur le serveur Node (réinitialisées au redémarrage).
- **Authentification volontairement omise** pour la fluidité de la démonstration hackathon.
- **Prochaines étapes** : ajout d'un mode hors-ligne (PWA + synchronisation différée sur la plage), dictée vocale Web Speech API, upload photo géolocalisée des déchets et authentification OAuth Surfrider.
