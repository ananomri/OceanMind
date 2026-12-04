# 🌊 OceanMind × DocAgent

> **Suivi citoyen des océans et de la qualité de l'eau.**
> Une application pour les surfeurs, conçue pour Surfrider Foundation Europe, avec un assistant documentaire multi-agents (DocAgent) qui transforme des observations en données propres et exploitables.

**🔗 Démo en ligne : https://ocean-mind-seven.vercel.app/**
**📄 Présentation de la solution et de l'architecture : [docs/OceanMind_DocAgent_Presentation.pdf](docs/OceanMind_DocAgent_Presentation.pdf)**

Projet réalisé pendant la **Nuit de l'Info 2026** (3-4 décembre) par l'équipe **« couldn't find a name »**.
Sujet national : *Suivre l'activité des surfeurs et l'exposition à leur milieu* (Surfrider Foundation Europe).
Défi : *DocAgent, Intelligent Multi-Agent Document Editing System* (Quicky Prime).

---

## 1. Le problème

Un tiers des surfeurs déclarent avoir eu une otite, une gastro-entérite ou une irritation cutanée après une session. Aujourd'hui, seule une surveillance **estivale** des eaux est imposée au niveau européen. Surfrider a besoin de données sur la fréquence des sessions, le temps d'exposition et les observations du milieu, mais la collecte actuelle se fait sur des **fiches papier**, fastidieuses et impossibles à étendre.

## 2. Notre solution

**OceanMind** accompagne le surfeur avant et après sa session et remonte les données utiles à Surfrider.

- **Avant la session :** prévisions de houle et de vent pour le spot choisi (Open-Meteo Marine).
- **Après la session :** le surfeur raconte sa session **avec ses mots**, et **DocAgent** fait le reste.
- **Pour Surfrider :** un tableau de bord (carte, graphiques, export CSV) pour visualiser et exploiter les données.

L'idée centrale : **supprimer le frein d'usage**. Écrire deux phrases est plus facile que remplir quinze champs.

## 3. DocAgent : l'assistant documentaire multi-agents

DocAgent analyse, vérifie, corrige et structure un texte libre. Il répond point par point au cahier des charges du défi.

| Exigence du défi | Ce que fait DocAgent |
|---|---|
| Analyser les contenus | **Agent Analyseur** : extrait une fiche structurée (spot, date, heures, fréquentation, produits, pollution) |
| Améliorer la qualité rédactionnelle | **Agent Correcteur** : corrige fautes et formulations, liste chaque changement avec sa raison |
| Vérifier la cohérence | **Agent Vérificateur** : détecte les informations manquantes, les contradictions et les valeurs impossibles |
| Structurer les informations | Sortie JSON validée par un schéma, qui pré-remplit le formulaire de session |
| Faciliter l'exploitation | Synthèse structurée et export Markdown / CSV |

Fonctionnalités de l'interface :
- Soumission d'un texte ou import d'un fichier `.txt`
- Discussion en langage naturel (« qu'est-ce qui manque ? », « fais un résumé »)
- **Vue des modifications** avant validation, avec Accepter / Refuser pour chaque changement
- Panneau des incohérences et informations manquantes
- Export du résultat final

### Exemple

**Texte saisi :**
> hier jai surfé a Hossegor de 17h a 16h30, on étais environ 25 dans leau, leau etait propre mais ya une bouteille en plastique, jai mis de la creme solaire

**DocAgent détecte :**
- ❌ L'heure de fin (16:30) est avant l'heure de début (17:00)
- ⚠️ « Eau propre » contredit la bouteille en plastique signalée
- ❓ La ville n'est pas indiquée

**Et propose :** « jai » devient « j'ai », « a Hossegor » devient « à Hossegor », « on étais » devient « nous étions », etc. Le surfeur accepte ou refuse chaque correction.

## 4. Architecture

```mermaid
flowchart TD
    U[Surfeur - navigateur] -->|texte libre ou .txt| UI[Interface Next.js]
    UI -->|POST /api/docagent| API[Route API serveur]

    subgraph DocAgent [Pipeline multi-agents - Gemini]
        A1[Agent 1 : Analyseur<br/>texte vers fiche JSON]
        A2[Agent 2 : Vérificateur<br/>manquants, contradictions]
        A3[Agent 3 : Correcteur<br/>fautes, reformulation, diff]
        R[Règles déterministes<br/>ex : heure de fin après début]
        K[(Base de connaissances Surfrider<br/>champs et glossaire)]
    end

    API --> A1
    K -.contexte.-> A1
    K -.contexte.-> A2
    A1 --> A2
    A1 --> A3
    A2 --> R
    R --> API
    A3 --> API
    API -->|fiche + incohérences + diff| UI

    UI -->|validation par l'utilisateur| DB[(Supabase PostgreSQL)]
    DB --> DASH[Dashboard Surfrider<br/>carte, graphiques, export CSV]
    UI --> W[Open-Meteo Marine<br/>prévisions houle et vent]
```

### Déroulement d'une requête

1. Le navigateur envoie le texte à la route serveur `POST /api/docagent`.
2. L'**Analyseur** produit la fiche structurée, validée par un schéma.
3. Le **Vérificateur** et le **Correcteur** travaillent en parallèle (ils sont indépendants), ce qui réduit le temps d'attente.
4. Des **règles déterministes** complètent les contrôles de l'IA.
5. L'interface affiche la fiche, les incohérences et les modifications proposées.
6. Après validation par l'utilisateur, la session est enregistrée puis visible dans le tableau de bord.

### Principes de conception

| Principe | Mise en œuvre |
|---|---|
| Un agent, une mission | Trois appels spécialisés plutôt qu'un seul prompt géant : meilleure fiabilité et résultats plus faciles à déboguer |
| L'humain garde le contrôle | L'IA propose, l'utilisateur valide chaque modification avant l'enregistrement |
| Ne rien inventer | Une information absente du texte reste vide et est signalée, jamais devinée |
| Sorties validées | Chaque réponse du modèle est vérifiée par un schéma Zod ; une nouvelle tentative est faite en cas d'échec |
| L'IA ne suffit pas pour la logique | Les règles évidentes sont vérifiées par du code déterministe, pas uniquement par le modèle |
| RAG léger | La liste des champs Surfrider et un glossaire sont injectés dans les instructions des agents : le contexte métier sans base vectorielle, adapté à la taille du projet |

## 5. Technologies

| Technologie | Rôle | Pourquoi ce choix |
|---|---|---|
| **Next.js** + **TypeScript** | Interface et routes serveur | Un seul projet pour le front et le serveur, typage pour travailler à deux |
| **Tailwind CSS** | Style | Interface rapide à construire, adaptée au mobile |
| **Google Gemini** (`gemini-2.5-flash`) | Moteur des agents | Rapide, sortie JSON native, quota gratuit |
| **Zod** | Validation des sorties IA | Rend les agents fiables en imposant la forme des données |
| **Supabase** (PostgreSQL) | Stockage des sessions | Base hébergée gratuite, aucun serveur à administrer |
| **Open-Meteo Marine API** | Prévisions de houle et de vent | Gratuite, sans clé d'API |
| **Leaflet + OpenStreetMap** | Carte des spots | Libre et gratuit |
| **Recharts** | Graphiques du tableau de bord | Simple à intégrer avec React |
| **Vercel** + **GitHub** | Hébergement et déploiement continu | Chaque mise à jour du code redéploie automatiquement |

Tous les services utilisés sont **gratuits**, ce qui rend la solution reproductible par l'association sans budget initial.

## 6. Intégration avec le projet principal

DocAgent n'est pas un outil à part : il est le **moyen de saisie** de la session OceanMind.

1. Le surfeur décrit sa session dans la page « Nouvelle session ».
2. DocAgent pré-remplit le formulaire de session et signale ce qui manque.
3. Après validation, la session alimente la carte, les graphiques et l'export CSV de Surfrider.
4. La synthèse structurée peut être exportée pour les rapports de l'association.

**Réutilisable :** DocAgent dépend d'un schéma de données et d'une base de connaissances. Pour l'intégrer dans une autre application web, il suffit de changer ce schéma et ce contexte : le pipeline reste identique, quel que soit le domaine fonctionnel.

## 7. Données personnelles, RGPD et AI Act

| Sujet | Mesure |
|---|---|
| Minimisation | Aucun compte requis ; seules les données utiles à Surfrider sont collectées ; le nom du waterman est facultatif |
| Sécurité des secrets | La clé API reste côté serveur et n'est jamais exposée au navigateur |
| Information de l'utilisateur | Un avertissement précise que les textes sont envoyés à l'API Gemini de Google et qu'il ne faut pas y saisir de données personnelles |
| Transparence (AI Act) | L'interface indique quand une proposition provient de l'IA |
| Contrôle humain | Aucune modification n'est appliquée sans validation de l'utilisateur |

## 8. Lancer le projet en local

```bash
git clone https://github.com/ananomri/OceanMind.git
cd OceanMind
npm install
cp .env.example .env.local   # Windows : copy .env.example .env.local
# Renseigner les variables dans .env.local
npm run dev
```

Ouvrir http://localhost:3000.

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Clé API Gemini (Google AI Studio) |
| `NEXT_PUBLIC_SUPABASE_URL` | URL du projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique `anon` de Supabase |

---

*Nuit de l'Info 2026. Merci à Surfrider Foundation Europe, Sogeti et Quicky Prime pour les sujets.*