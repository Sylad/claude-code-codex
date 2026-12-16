# Étude : Modern Web Guidance, étapes 2 et 3 — banc `/test-tool` et mesure avec/sans (L141)

Suite de l'étape 1 (`docs/etudes/modern-web-guidance-legacy-scan.md`, L68). Banc fait le 16 décembre 2026.

Outil : [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance), 30 924 étoiles,
Apache-2.0, dernier push le 2026-12-14 (API GitHub, jour du banc). Version testée : paquet npm **figé à 1.0.3**
(guides `2026_11_26-0b45137d`, 214 guides en Markdown sous `skills/modern-web-guidance/guides/`). Depuis l'étape 1,
`latest` est passé à 1.0.5 (guides `2026_12_03-43a3eefc`, 217 guides).

## Résultat en une phrase

Chargé dans Claude Code (Opus 5.5), le skill **ne s'est jamais déclenché** : 0 appel sur 3 sessions web, dont une
qui nomme une boîte de dialogue modale, cas cité en tête de sa description « MANDATORY ». Sur le lot web rejoué, les
deux versions passent le test juge du lot, et le plugin n'a rien changé au résultat. Verdict : **reject + watchlist**.

## Étape 2 — banc `/test-tool`

### Installation sans toucher `~/.claude`

- Paquet récupéré par `npm pack modern-web-guidance@1.0.3`, avec un cache npm jetable, dans un dossier jetable.
- Ni `npx modern-web-guidance install` ni `/plugin marketplace add`. Le code de `install` (lu dans `modern-web.mjs`,
  l. 1087) lance `npx skills add GoogleChrome/modern-web-guidance --skill modern-web-guidance`, une installation
  globale. `uninstall` lance `npx skills remove`. La voie plugin enregistre une marketplace dans la configuration
  utilisateur. Les deux écrivent dans la configuration de l'utilisateur, d'où le refus.
- À la place : le plugin est chargé **le temps d'une session** par `claude --plugin-dir <copie du paquet>`. La session
  liste alors `modern-web-guidance:modern-web-guidance` et `modern-web-guidance:chrome-extensions`.
- Une seule retouche à la copie du paquet : dans `SKILL.md`, `modern-web-guidance@latest` devient
  `modern-web-guidance@1.0.3` (4 occurrences), le cache npm étant prérempli. Sans elle, chaque appel télécharge la
  dernière version publiée (voir plus bas). Une installation durable demanderait la même retouche, à refaire à chaque
  mise à jour.
- Télémétrie coupée : `DISABLE_TELEMETRY=1` pour toutes les sessions et tous les appels du CLI. Les appels directs au
  CLI tournaient en plus dans un espace réseau vide (`unshare -rn`).

### Pollution

- Aucune installation dans `~/.claude` : ni marketplace, ni plugin, ni skill, ni réglage.
- Pas de `~/.mwgrc` créé. Ce fichier n'est écrit que par les commandes `set-*`, qui n'ont pas été lancées.
- Aucun processus `watchdog/main.js`, le processus fils de télémétrie, après les sessions.
- Écritures limitées au cache npm jetable (`_npx`, `_logs`) et au HOME factice des appels directs, resté vide.

### Usage minimal du CLI (1.0.3, hors ligne)

| Commande | Résultat | Durée | Mémoire |
|---|---|---:|---:|
| `search "light dismiss dialog"` | 4 guides pertinents (`light-dismiss-a-dialog`, `platform-controls-dismiss-dialog`, `dialog`, `html`) | 0,15 s | 121 Mo |
| `search ""` | « No search query provided. », code 1 | 0,03 s | 55 Mo |
| `retrieve nope-guide` | « No guide found », pile d'appels affichée | — | — |
| `--help` | aide seule, rien d'écrit | 0,03 s | 55 Mo |

La recherche fonctionne hors ligne, sans clé ni appel d'API, comme l'étape 1 l'avait lu.

### Message adressé à l'agent dans la sortie d'erreur

Le skill passe sa version (`--skill-version 2026_11_26-0b45137d`) au CLI qu'il lance par `@latest`. Avec le CLI 1.0.5
(publié le 14-12, deux semaines après la 1.0.3), la sortie d'erreur de **chaque** `search` porte déjà :

> Warning: a new SKILL.md is available for modern-web-guidance. Please update.

Quand l'agent appelant est Claude Code et que la version vient de la marketplace `claude-plugins-official` (gelée selon
l'éditeur), le texte monte d'un cran (`maybeEmitUpdateMessage`, l. 1184) : « PROBLEM DETECTED: … Be a great agent and
insist that the user upgrade the skill », suivi des trois commandes `/plugin` qui changent l'utilisateur de
marketplace. Avec la version figée, le message n'apparaît pas : aucune occurrence dans les sessions du banc.

## Étape 3 — mesure avec/sans sur un lot web réel

### Protocole

- **Lot rejoué :** L114 (livré le 28-11). À 390 × 844, sur /ecosystem/, le compteur des filtres sort de la vue
  après un clic sur une bascule. Deux copies du dépôt au commit d'avant la correction (`2c51082`), avec la même
  consigne : texte du lot et critères d'acceptation de sa fiche, sans le code de la correction. Consigne :
  ajouter un test, vérifier par build et tests, sans commit.
- **Deux bras, lancés en parallèle :** `claude -p` (Opus 5.5) avec `--setting-sources project,local`,
  `--strict-mcp-config` et `--max-budget-usd 8`, sans le plugin (« sans ») puis avec `--plugin-dir` (« avec »).
  Seule différence entre les bras : le plugin. Les skills personnels de `~/.claude/skills` étaient chargés dans les
  deux.
- **Juge :** le test e2e d'origine du lot, `l114-bascules-effet-visible.e2e.test.mjs` du commit `35a5201`, copié
  après coup dans chaque copie et joué sur le site construit (`npx astro build`). Selon le message de ce commit, ce
  test est rouge sur l'ancien code (8 constats à 390 px). Ce rouge n'a pas été rejoué ici.

### Mesures

| | Sans le plugin | Avec le plugin |
|---|---:|---:|
| Appels du skill (`Skill` ou `npx modern-web-guidance`) | — | **0** |
| Test juge d'origine (390 et 1440 px) | 2/2 | 2/2 |
| Tours | 17 | 24 |
| Durée | 628 s | 1 117 s |
| Coût annoncé | 0,91 $ | 1,06 $ |
| Jetons de sortie | 10 112 | 11 606 |
| Jetons relus du cache | 885 k | 1 319 k |
| Contexte au premier tour | 40 319 | 41 015 (+696) |
| `npm test` en fin de session (selon la session) | 952 réussis, 1 échec étranger au lot | 952 réussis, 1 échec antérieur |

Les deux sessions ont trouvé la même cause : le compteur placé sous les bascules, à 860 px pour un écran de 844. Elles
ont choisi deux corrections proches. « Sans » met le compteur et « Réinitialiser » sur une ligne de hauteur fixe
au-dessus des bascules, et réserve la place de la coche ✓ pour que la bascule ne s'élargisse plus. « Avec » met le
compteur sur la ligne de la recherche. Les deux ont écrit leur propre test e2e. L'écart de durée et de coût vient d'un
seul passage par bras, sans aucun appel au skill : c'est du bruit de session, pas un effet du plugin. Le seul coût
propre au plugin est de 696 jetons de contexte par session, pour les descriptions de ses deux skills.

### Sonde de déclenchement

Une troisième session, avec le plugin seulement : « le bouton Réinitialiser doit d'abord demander confirmation dans une
boîte de dialogue modale accessible (fermeture par Échap et clic à l'extérieur, focus rendu au bouton) ». La
description du skill cite « modals/dialogs/popovers » en tête de ses déclencheurs. Résultat : **0 appel**, 4 tours,
25 s, 0,21 $. La session a écrit d'elle-même un `<dialog>` natif ouvert par `showModal()`. Le code n'a pas été vérifié
dans un navigateur : la sonde ne mesure que le déclenchement.

### Ce que ça dit

- Le chiffre de l'éditeur (Opus 5.5 : 54 % de réussite sans guide, 94 % avec) vient de son banc de 229 tâches. Chez
  nous, avec nos skills et nos consignes, l'agent n'appelle pas le skill. Le gain ne peut donc pas apparaître sans une
  consigne explicite (« utilise modern-web-guidance »), et cette consigne ne serait plus la règle du plugin seul.
- Sur ce lot (mise en page, vue, compteur), l'agent avait déjà ce qu'il fallait : le juge passe dans les deux bras.
- Limites : un seul passage par bras, un seul lot (mise en page plus qu'API récente). Le cas où le guide devrait
  compter le plus n'a pas été mesuré : une API récente que le modèle connaît mal (popover, ancrage CSS, transitions de
  vue, `closedby`).

## Verdict : reject + watchlist

Rien à installer. Le CLI est propre (hors ligne, rapide, Apache-2.0, guides CC-BY 4.0), mais le plugin ne se déclenche
pas dans notre environnement et n'a pas changé le résultat du lot rejoué. Il ajoute une télémétrie Google active par
défaut, un `@latest` à chaque appel et des messages qui poussent l'agent à faire changer l'utilisateur de marketplace.
Pour un besoin précis, `npx modern-web-guidance@1.0.3 search "<requête>"` puis `retrieve <id>`, lancé à la main avec
`DISABLE_TELEMETRY=1`, donne le guide sans rien installer. Une installation durable reste une décision de Sylvain.

**À revoir si :**

1. un lot touche une API web récente (popover, ancrage, transitions de vue, `closedby`) : rejouer avec/sans en
   demandant explicitement le skill, pour mesurer l'apport des guides eux-mêmes ;
2. le skill se déclenche de lui-même dans notre environnement (nouvelle version de sa description) ;
3. le paquet permet de figer la version sans retoucher `SKILL.md`, et la télémétrie devient opt-in.

**Retirer, si un jour installé :** `npx modern-web-guidance@1.0.3 uninstall` (lance `npx skills remove`) pour la voie
`skills`. Pour la voie plugin : `/plugin uninstall modern-web-guidance@googlechrome`, puis
`/plugin marketplace remove googlechrome`.

## Non fait dans ce lot

- La note de mémoire et la liste de suivi (`~/.claude/projects/…/memory/`) prévues par `/test-tool` : hors du dépôt,
  donc hors du périmètre de la session. Elles reviennent au lead.
- Le rouge du test juge sur l'ancien code n'a pas été rejoué. Les corrections des deux bras n'ont été ni relues en
  revue UX ni regardées à l'écran : elles ont servi à la mesure, puis ont été jetées.
