# Étude : Modern Web Guidance, étape 1 — lecture du dépôt et `legacy-scan` (L68)

Outil : [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), paquet npm
`modern-web-guidance` 1.0.3 (publié le 30 novembre 2026), version des guides `2026_11_26-0b45137d`. Dépôt GitHub lu au
commit `9eb7c28` du 30-11. Étude faite le 1er décembre 2026.

Périmètre de l'étape 1 : lire le dépôt (README, licence, rôle de `legacy-scan`, télémétrie), puis lancer `legacy-scan` en
lecture seule sur le front d'AetherWX et celui de warhammer40k, et trier les pistes. Rien n'a été installé dans la
configuration de Claude Code, et aucun des deux dépôts n'a été modifié : `git status` est vide avant et après le scan.

## Ce qu'est l'outil

- **Un skill et un CLI.** Le skill `modern-web-guidance` (environ 205 jetons au chargement) demande à l'agent d'appeler
  `npx -y modern-web-guidance@latest search "<requête>"`, puis `retrieve <id>`. Le CLI renvoie alors un guide (motif
  moderne, pièges, solution de repli). Le paquet contient 239 fichiers de guides en Markdown, un index d'embeddings
  quantifié et un moteur BM25. La recherche se fait **hors ligne**, sans clé ni appel d'API. Un second skill,
  `chrome-extensions`, est livré à part.
- **Qui le porte.** Les équipes Chrome, Edge, Firefox et MDN, selon le README. Le dépôt GitHub n'est qu'une copie de
  publication : les sources du CLI vivent dans `GoogleChrome/modern-web-guidance-src`, et le CLI n'existe que dans le
  paquet npm (`modern-web.mjs` 46 Ko, `legacy-scan.mjs` 5,1 Mo, qui embarque le compilateur TypeScript).
- **Licences.** Le code est sous Apache-2.0 (fichier `LICENSE` à la racine). Les guides sont sous CC-BY 4.0, et une
  partie est tirée de MDN et des spécifications W3C, WHATWG et IETF.
- **Installation.** `npx modern-web-guidance@latest install` lance un assistant interactif. Le paquet propose aussi des
  manifestes de plugin pour Claude Code (`.claude-plugin/`), Codex, Cursor, Gemini, Grok et Kimi.
- **Chiffres annoncés.** Le README affiche ses évaluations : 229 tâches, notées par Playwright. Pour Claude Code avec
  Opus 5.5, il annonce 54 % de réussite sans guide et 94 % avec (+40 points, mesure du 20 novembre). C'est leur banc :
  nous ne l'avons pas refait.

## `legacy-scan`

`legacy-scan [chemin] [--json] [--guide <id>] [--include-docs-and-tests] [--max-files <n>]` fait une analyse statique. Il
applique 52 règles déterministes, tirées de 38 guides, soit environ 20 % du corpus selon l'outil lui-même. Il saute par
défaut la documentation et les tests, et ne modifie aucun fichier. Chaque piste arrive avec sa grille de tri :
`keepWhen` (la garder) et `dropWhen` (l'écarter). Le skill demande à l'agent de l'appliquer : **c'est à l'agent de
trier**, et le scanner ne lit ni `tsconfig` ni la liste des navigateurs. Le skill réserve `legacy-scan` à une demande
large de modernisation, jamais au travail sur une fonction précise.

## Télémétrie

Lu dans le code du paquet 1.0.3 :

- La télémétrie est **active par défaut**. `ClearcutLogger` lance un processus fils détaché, `watchdog/main.js`, qui
  poste par lots vers `https://play.googleapis.com/log?format=json_proto` (log source 2921).
- Données envoyées : nom de l'agent appelant (détecté), système, version, requêtes `search`, identifiants des guides
  lus, commande lancée (`legacy-scan` compris), latence par tranche, succès. Le README affirme que les invites brutes ne
  sont pas collectées, et le code ne les envoie pas.
- Désactivation : `DISABLE_TELEMETRY=1` (ou `true`). Le logger ne se crée pas et le processus fils n'est pas lancé
  (`isTelemetryEnabled()` dans `modern-web.mjs`). La télémétrie est aussi coupée sous `node --test`.
- Pour ce test, nous avons ajouté une seconde barrière : chaque exécution tournait dans un espace réseau vide
  (`unshare -rn`), donc rien ne pouvait sortir, même en cas d'erreur dans la désactivation.
- Les écritures sur disque se limitent à un journal facultatif (`ENABLE_FILE_LOGGING=true`, désactivé par défaut) et au
  fichier `.mwgrc`, écrit seulement par les commandes `set-allow-*`.

## Lancement

Le paquet a été récupéré par `npm pack` dans un dossier temporaire, avec un cache npm temporaire lui aussi. Le scan a
été lancé avec Node 22.23.5 et `DISABLE_TELEMETRY=1`, réseau coupé :

| Front | Fichiers lus | Docs et tests sautés | Pistes | Durée | Mémoire |
|---|---:|---:|---:|---:|---:|
| AetherWX (`maritime-atlas/frontend`, Angular 19.2, TS 5.6) | 395 | 349 | 32 | 1,5 s | 262 Mo |
| warhammer40k (`frontend`, Angular 20.3, TS 5.9) | 153 | 282 | 13 | 0,9 s | 213 Mo |

Les deux fronts ont la même configuration : `tsconfig` avec `target` ES2022 et `lib: ["ES2022", "dom"]`. Ce réglage
décide de la moitié du tri : `toSorted`, `toReversed` et `findLast` relèvent d'ES2023, `Promise.withResolvers` d'ES2024,
et TypeScript les refuse sans montée de `lib`. La grille de l'outil le dit elle-même : « tsconfig lib/target older than
ES2023 » fait partie des cas `dropWhen`.

## Tri des pistes

### AetherWX — 32 pistes : 5 utiles, 1 utile hors navigateur, 25 sans objet aujourd'hui, 1 bruit

**Utiles :**

- `js/structured-clone`, 2 pistes : `src/app/models/display-profile.model.ts:264` et
  `src/app/pages/profiles/profiles-page.component.ts:807` copient l'arbre d'un profil par
  `JSON.parse(JSON.stringify(...))`. Il s'agit de données JSON simples, et `structuredClone` est déjà utilisé ailleurs
  dans le même front (`dashboard.logic.ts:316`). Remplacement direct, à couvrir par les tests existants du profil.
- `js/error-cause`, 3 pistes : `src/app/services/epsg-io.ts:69`, `src/app/services/map-projections.ts:312` et `:330`
  rejettent une erreur attrapée en recopiant son seul message dans le texte. `{ cause: e }` est en ES2022, déjà dans
  `lib`. Il faut garder le message, que l'utilisateur voit, et y ajouter la cause : la pile d'origine reste lisible. Le
  gain est réel mais faible, il sert au débogage.

**Utile hors navigateur :**

- `js/copying-array-methods` sur `scripts/gen-news.mjs:262` : script Node 22, hors `tsconfig`, donc `toSorted`
  disponible. Le gain est cosmétique.

**Sans objet au réglage actuel :**

- `js/copying-array-methods`, 23 pistes. Exemples : `src/app/components/map-view/layer-legend.render.ts:112`,
  `src/app/models/palette.model.ts:118`, `src/app/pages/globe/measure-tool.ts:149` et
  `src/app/pages/globe/sigmet-draw-tool.ts:276` et `:280`. Toutes sont justes sur le fond : ce sont de vrais tableaux,
  copiés avant `sort` ou `reverse`. Mais `lib` vaut ES2022, et la grille de l'outil les écarte. Elles ne deviendraient
  utiles qu'après une montée de `lib` en ES2023, décision à part : 7 de ces copies sont des tris de
  `palette.stops`, sans effet sur le rendu.
- `js/promise-with-resolvers`, 2 pistes. `src/app/pages/globe/obs-layer-status.ts:150` relève d'ES2024, hors `lib`.
  `src/app/pages/globe/globe-obs.testing.ts:81` est une aide de test que le filtre de l'outil n'a pas reconnue (suffixe
  `.testing.ts`).
- `format-human-readable-durations`, 1 piste : `src/app/pages/admin/admin-ops.logic.ts:142` produit un format maison
  voulu (« 3 j 4 h », « 1 h 17 min »). `Intl.DurationFormat` donnerait un autre texte et n'a pas de types dans TS 5.6.
  C'est du bruit.

**Vrai négatif à noter :** `src/styles.scss:162` déclare des `::-webkit-scrollbar` mais n'est **pas** signalé, parce
que la même feuille définit déjà `scrollbar-width` et `scrollbar-color` (ligne 159). Le scanner applique donc bien
certaines de ses règles d'exclusion.

### warhammer40k — 13 pistes : 1 utile (3 lignes), 10 sans objet aujourd'hui

**Utile :**

- `customize-scrollbar-color-and-thickness`, 3 pistes : `src/styles.scss:167`, `:169` et `:170` règlent la barre de
  défilement globale par les seuls pseudo-éléments `::-webkit-scrollbar`. Firefox garde donc la barre du système. Le
  dépôt utilise déjà `scrollbar-width` et `scrollbar-color` dans des styles locaux (`_gallery-filtres.scss:25`), mais pas
  à la racine. La correction tient en deux lignes (`scrollbar-width: thin; scrollbar-color: #333 #111;` sur `*`), et le
  changement se voit à l'écran : il passe par une revue UX.

**Sans objet au réglage actuel :**

- `js/copying-array-methods`, 10 pistes. Exemples : `src/app/features/videos/videos.component.ts:510`, `:512` et `:514`,
  ou `src/app/features/series/series.component.ts:379`. Même raison que pour AetherWX : `lib` ES2022.

### Bilan du tri

| | Pistes | Utiles | Sans objet (config) | Bruit |
|---|---:|---:|---:|---:|
| AetherWX | 32 | 6 (dont 1 script Node) | 25 | 1 |
| warhammer40k | 13 | 3 (1 correction) | 10 | 0 |
| **Total** | **45** | **9 (20 %)** | **35** | **1** |

Aucune piste n'est un défaut visible pour l'utilisateur, sauf la barre de défilement de warhammer40k sous Firefox.
Aucune n'est fausse sur le plan technique : le scanner se trompe peu, mais il ne connaît pas la configuration du projet.
Il laisse donc à l'agent un tri que la grille `dropWhen` rend facile.

## Points de vigilance pour l'étape 2

- **Déclenchement très large.** La description du skill impose « MANDATORY: Execute FIRST for all HTML/CSS and
  clientside JS tasks ». Chaque tâche de front ferait donc un ou plusieurs appels `npx`.
- **Version non figée.** Le skill appelle `@latest` à chaque fois. Le paquet change chaque semaine (1.0.0 le 10-11,
  1.0.3 le 30-11). Il faut figer la version, ou accepter de télécharger du code neuf à chaque appel.
- **Télémétrie Google par défaut.** Chaque requête de recherche part, sauf `DISABLE_TELEMETRY=1`. Une installation
  durable demande de poser la variable pour Claude Code. C'est une décision de Sylvain, déjà notée au lot.
- **Message dans la sortie d'erreur.** Le CLI peut afficher « PROBLEM DETECTED », et demander à l'agent de faire changer
  l'utilisateur de marketplace Claude Code si la version du skill est ancienne (`maybeEmitUpdateMessage`). C'est un texte
  écrit pour piloter l'agent, à surveiller pendant le banc.
- **Recouvrement.** Le skill `interface-utilisable` couvre déjà la mise en page et l'accessibilité. Modern Web Guidance
  porte plutôt sur les API de la plateforme : `dialog`, `popover`, ancrage, transitions de vue, `structuredClone`, etc.

## Conclusion : passer à l'étape 2, sur le skill et pas sur `legacy-scan`

**`legacy-scan` seul ne justifie pas une adoption.** Il est rapide (moins de 2 s), hors ligne et sans écriture, mais sur
nos deux fronts il donne 9 pistes utiles sur 45, toutes de faible portée. Lancé une fois, il a déjà rendu ce qu'il
avait à rendre. Deux petites corrections en sortent, à proposer comme lots dans leurs dépôts. AetherWX : `structuredClone`
et `cause` (5 lignes). warhammer40k : barre de défilement standard (2 lignes, revue UX). La montée de `lib` en ES2023 est
une question séparée, sans gain visible.

**L'étape 2 (`/test-tool`) vaut le coût, à condition de la cadrer.** La valeur annoncée tient au skill (`search` puis
`retrieve` pendant le codage, +40 points annoncés pour Opus 5.5), pas au scanner, et l'étape 1 ne la mesure pas. Le
banc doit :

1. installer dans une sandbox, avec `DISABLE_TELEMETRY=1` et la version figée (`modern-web-guidance@1.0.3`, pas
   `@latest`) ;
2. mesurer la pollution : fichiers écrits, `~/.mwgrc`, processus fils détachés ;
3. compter les déclenchements du skill sur une tâche de front et sur une tâche hors front, pour vérifier qu'il ne part
   pas sur le backend malgré son « MANDATORY » ;
4. relever tout message de la sortie d'erreur qui pilote l'agent.

L'étape 3 (avec ou sans, sur un lot web réel) dira si le gain annoncé tient chez nous.
