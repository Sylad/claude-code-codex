# Carte du site claude-code-codex

## Écrans

- `/ce-qu-on-apprend/` (L142) — une carte par leçon des 30 derniers jours (`data-lecon` : règle, date, quand,
  mécanisme, chiffre), date du relevé (`data-releve`), phrase d'attente si la liste est vide (`data-vide`). Contenu :
  `src/data/lecons.json`, produit par `scripts/lecons.mjs <source> --noms <liste privée hors dépôt>`. Lien dans le pied
  de page. Une leçon n'y paraît que relue : `relu` (empreinte SHA-256 de ses cinq champs) posé une à la fois par
  `scripts/lecons-relire.mjs <source> --poser <empreinte>` ; sans `relu`, ou texte modifié depuis, elle attend et la
  commande la nomme. Refus à l'ajout : formes fermées (e-mail, IP, chemin absolu, adresse web hors liste) et mots de
  la liste privée ; le build revérifie `relu`, les formes, la fenêtre et les doublons, sans la liste
  (`src/lib/lecons-formes.mjs`). Plus de filtre de noms propres. Au 30-12 : aucune leçon relue par le lead, la page
  affiche sa phrase d'attente.
  Formes lues comme un lecteur les voit (NFKC, caractères invisibles retirés) ; aussi refusés : `$HOME/…`,
  `%USERPROFILE%\…`, tout `/mot` hors de `CHEMINS_PERMIS` (arbitrage du 30-12 : la règle des chemins Unix est inversée, plus de liste de racines ; `50 €/mois`, `</li>`, `/foo/g` sont donc refusés), tout `/` collé à une option (`-czf/srv/…`), IP à zéros de tête sur trois chiffres ou privée après
  « version », `https:/hôte`, nom de la liste collé ou joint par un seul `_`/`.`. Laissés à la relecture (même forme qu'un texte permis) : hôte nu, `compte@machine`, téléphone. La revue du lot (cas voisins) n'était pas lisible depuis le run.

- `/case-studies/pourquoi-cadence/` (L73, D-2) — « Pourquoi cadence » : les cinq besoins de Sylvain (8 nov. 2026),
  la définition en une phrase (`data-definition`), un schéma besoin → pièce (`data-schema="besoins-mecanismes"`,
  viewBox 340 de large, plafonné à 26rem au bureau), les preuves chiffrées (`data-chiffre`, chacune avec date et
  source `docs/…` du dépôt cadence, lien GitHub), « Ce que les mesures ne prouvent pas » (`data-limites`), puis
  l'installation npm et les liens dépôt / paquet. Lien depuis « Pour aller plus loin » de `/case-studies/cadence/`.

- Bloc de revue (L21, `components/site/RevueContenu.astro`, `data-revue`) sous le PageHero de `/ecosystem/`,
  `/theory/`, `/learning/`, `/videos/`, et avant la liste des outils de `/case-studies/` : dernière revue, rythme
  (30 jours), prochaine revue ; `<details>` « Ce que cette revue a vérifié » (mis à jour, signalé périmé, pas
  revérifié). « Revue en retard » rendu au build et révélé par un script si la date passe sans nouveau build.
- `/ecosystem/` : section « Actualités de l'écosystème » (`VeilleEcosysteme.astro`, `data-veille`) APRÈS le catalogue
  officiel (le catalogue reste au-dessus du pli, test L6/t2), avant la section community.

- Deux langues, contenu partagé (L112, D-6, D-7) : chaque page existe aussi sous `/en/`. Traduite (`TRADUITES` de
  `src/lib/langues.mjs`) : enveloppe `src/pages/en/<page>.astro` → `src/components/pages/<Page>.astro` (`langue`),
  textes dans `src/contenus/<page>/fr|en` ; sinon route générale `src/pages/en/[...page].astro` (texte français dans
  `<div lang="fr" data-contenu-fr>`, bandeau `data-non-traduite` « Not translated yet. », canonique française). Un
  seul contrôle de langue, dans la barre (`Navbar.vue`, `data-selecteur-langue`, code de l'autre langue, icône dès
  xl ; sur téléphone en tête du menu, « Language / Français ») ; `SelecteurLangue.astro` supprimé. 404 anglaise :
  `src/pages/en/404.astro` → `dist/en/404.html` (intégration `page404Anglaise` d'`astro.config.mjs`).
  Après la revue de code et UX (L112, 28-11) : sous /en/, une page sans anglais a son `<title lang="fr">` (titre
  français marqué, pas traduit) ; au pointeur grossier le contrôle de langue fait 44 × 44 px (`pointer-coarse:min-w-11`,
  barre anglaise à 1024 px tactile : 16 px après le logo, juste au seuil). `en.ts` de l'étude cadence se conforme au type
  du français par `satisfies ContenuEtudeCadence` (`Partage<typeof FR>`, sans `nombres`/`passages`, propres au français) ;
  R5 charge fr.ts/en.ts par Vite et compare les clés à toute profondeur ; R7 : enveloppes de `src/pages/en/` ⇔
  `TRADUITES`. `langues.mjs` garde `?requête` et `#ancre` après la barre finale (`avecBarre`, `autreLangue`, `lienDans`).

## Workflow de revue du contenu (L21)

- Source unique : `src/lib/revue-contenu.mjs` (`PAGES_REVUES` : `derniereRevue`, `corrige`, `perimes` avec source et
  date de relevé, `nonVerifie`) et `src/data/veille-ecosysteme.mjs` (actualités datées `publie`/`releve`, sourcées,
  plus récente en tête, rattachées à une page). Le build échoue sur une date invalide ou future.
- À chaque revue : partir des résumés `veille/AAAA-Sww.md` du dossier parent, vérifier chaque fait sur sa source en
  ligne (notes de version GitHub, doc Anthropic, API GitHub pour étoiles/licences/push, contrôle des liens), mettre à
  jour la page puis sa fiche de revue ; un commit par page.
- Trace de chaque revue (L146) : `docs/etudes/revue-AAAA-MM-JJ.md` (page, affirmation, source, résultat) et ses relevés
  bruts `…-releves.json` (liens, dépôts, chaînes, flux). `derniereRevue` n'avance que si le tableau de la page est complet.
- Étoiles des outils : `TOOLS_SURVEYED_AT` = relevé commun ; `releveBanc` seulement pour un essai POSTÉRIEUR à lui. Au
  relevé commun suivant, la fiche passe à `stars`/`lastPush` et perd `releveBanc` (`depotReleve` si le dépôt n'est pas
  celui que nomme l'adresse). Les tests L56, L84, L101, L122 et L126 suivent ce passage.

## Décisions

- Un chiffre de cadence n'entre sur le site qu'avec sa date et le fichier du dépôt cadence qui le porte ; les chiffres
  défavorables sont dits sur la même page (L73).
- Revue L73 (19-11) : de la publication 2.0.0, seule la séquence AetherWX est citée (1990 s contre 2470 s, 18 contre
  12 tests, 0 contre 2 régressions, mais 2 contre 1 défauts et juge aveugle pour Claude seul) ; le cumul n'est plus
  présenté (demandes isolées = deux bras identiques) ; la garde rouge de la 2.0.0 est dans les limites. Aucune
  citation de Sylvain qui ne soit dans le dépôt cadence ; la liste des besoins renvoie à 2026-11-08-banc-sequence-design.md.
- D-2 reste « ouverte » tant que la page n'est pas en ligne : c'est le lead qui la passe à « livrée » (URL + sha).
- Index `/case-studies/` : la page a sa carte « Pourquoi cadence » dans « Récits transverses », juste après la carte
  cadence (revue UX r3, Nielsen 4 et 6) ; le compte « 8 apps » ne bouge pas (R10 de cadence-case-study). Texte de la
  carte sans chiffre : seule la page porte les chiffres sourcés.
- Schéma : boîtes 8-150 et 178-332 (bords extérieurs de 8 unités), chaque libellé a 10 unités de marge à gauche et
  au moins autant à droite (« Revue code et écran » touchait le bord à 320 px).
- Où publier hors du codex : proposition dans le rapport du run L73 seulement, rien publié sans accord de Sylvain.
- Revue r2 (19-11) : la Nouveauté du 19-11 dit la même chose que la page (séquence 2.0.0 chiffrée, défauts et juge
  défavorables, « demande différée », les cinq limites avec leurs chiffres) ; `docs/verite-site.md` relève chaque
  affirmation actuelle de la page, sourcée (le cumul 2.0.0 n'y est plus). Le contexte d'origine de la demande (champ
  `origine` de D-2) ne s'écrit nulle part dans le code : R8 le lit au moment du test.
- Les données Nouveautés (`public/nouveautes-data/`) : toute session qui ajoute ou modifie une entrée lance
  `cd frontend && npm run news` et commite le JSON et les captures copiées (L21, 22-11 : la porte était rouge, le run
  ne les avait pas régénérées — `tests/nouveautes.test.mjs` compare au build frais).

- L74 (contraste de l'accent, revue r1 du 20-11) : le voile du fond fixe reste celui de L74 (décision de Sylvain) ;
  c'est le texte qui change. Plus aucun texte accent semi-transparent (`text-claude/60|70|80`) : intertitres du
  tableau de l'encyclopédie AetherWX, en-têtes du tableau SuperClaude, liens « Case study » / « Deep dive » et
  numéros des cartes, badge RSS, invite `$` passent en `text-claude` plein ; les liens de cartes de
  `/case-studies/` gardent un retour au survol par `hover:underline`.

- L21 (22-11) : rythme de revue 30 jours pour les cinq pages (la veille est hebdomadaire). Seul le résumé S47 existait
  dans `veille/` (S45, S46 absents). Le renommage Task → Agent (v2.1.63) n'a pas été revérifié : dit sur la page.
  Une actualité sans date de publication porte la date du relevé, marquée « Relevé le ».
- `tests/lib/e2e-dist.mjs` `worstPixelContrast` amène l'élément dans la vue avant de le capturer (L21 : le bloc de
  revue pousse le premier bouton « copier » de `/ecosystem/` sous le pli de 900 px).

- L88 (24-11, WCAG 1.4.10, passe 2 après la revue r1) — aucun mot coupé sans trait d'union à 320, 390 et 768 px,
  texte de 100 à 200 % :
  - `src/lib/cesure.mjs` (chargé par BaseLayout, servi en fichier `_astro/BaseLayout…js` via `assetsInlineLimit`)
    repère les seuls mots coupés de force par `overflow-wrap: anywhere` (ailleurs qu'après un trait d'union ou une
    barre oblique écrits, ou qu'à une césure dessinée). Un mot est enveloppé dans `<span data-cesure>` (seul en
    `hyphens: auto`, `hyphenate-limit-chars: 6 3 3`, global.css) ; après une élision (« d'implémentation ») seul le
    mot qui suit l'apostrophe ; un nom ou identifiant reçoit des `<wbr>` à ses bornes (après un signe, avant « ( »
    ou « < », camelCase, lettres/chiffres) ; un nombre soudé par une insécable (« 149 888 ») passe entier à la
    ligne ; dans un conteneur flex/grid le texte est d'abord mis dans un `<span>` (sinon chaque span devient une
    colonne). Repli pour un nom que rien ne coupe : double `<span data-cesure-vu aria-hidden>` (U+00AD, non
    sélectionnable) + `<span data-cesure-copie>` hors écran (nom accessible et texte copié sans U+00AD).
    Dans un îlot Vue, rien n'est posé dans le DOM : l'élément reçoit `data-cesure` (un nom y reste coupé par
    overflow-wrap, compté à part par le test). Tout est défait avant chaque calcul (recalcul à chaque changement
    de taille du <body> et après navigation) ; `<html data-cesure-mesure>` = taille du <body> au dernier calcul.
  - Le dictionnaire français de Chromium ne coupe pas « changé », « confiance » : les gouttières et cartes ne
    grandissent plus avec le texte. Une seule source : jetons `--spacing-borne-{3,4,5,6,10}` (`min(n × 0,25 rem,
    n × 4 px)`, `@theme static` de global.css) → utilités `p-borne-5`, `px-borne-4`, `-mx-borne-5`, `left-borne-3`… ;
    BookSchema lit `var(--spacing-borne-5/6)`. Aucune valeur `min(…rem,…px)` recopiée (test).
  - Les h1 (/, /nouveautes, /livre-de-bord, /plan-de-travail) et les chiffres de RtkStats sont revenus en rem
    (WCAG 1.4.4, F94 : ils doublent à 200 %) ; PageHero (/learning, /start…) reste borné en vw comme en prod.
  - Rendu au réglage normal : aucune césure posée de 390 à 1440 px à 100 % ; seuls des <wbr> là où la page
    servie coupait déjà un nom sans trait (5 pages, vérifié sur la page sans script).

- (L112) Contenu partagé plutôt que pages copiées (décision de Sylvain le 28-11) : une page traduite = une mise en
  page + deux jeux de textes ; la part de mise en page copiée sous `src/pages/en/` passe de 56 % à 0 % (test R2).
  Une page non traduite est servie sous `/en/` en français, signalée par un bandeau, et pointe sa canonique vers la
  page française (pas de contenu en double pour les moteurs) ; les liens de la barre et du pied /en/ restent sous
  /en/ avec `hreflang="fr"` vers une page non traduite. La barre du bureau gagne la place du contrôle en passant
  le retrait des entrées de 8 à 6 px entre 64em et 80em (marges gauche et droite égales, mesurées).

## Tests

- `frontend/tests/l112-contenu-partage.test.mjs` (statique) : enveloppes seules sous `src/pages/en/`, part de mise en
  page copiée ≤ 5 % (diagnostic), liste des pages sans anglais, un seul `data-selecteur-langue` (Navbar.vue), mêmes
  clés fr/en, module des langues. `l112-langue-globale.e2e.test.mjs` (lit `dist`) : chaque page sous /en/ avec
  bandeau, `lang="fr"` et canonique ; contrôle unique dans la barre ; liens /en/ ; 404 anglaise (statut 404) ;
  parcours /about/ → /en/about/ → retour à 1440 et 390 px.

- `frontend/tests/l73-pourquoi-cadence.e2e.test.mjs` (lit `dist`) : besoins, définition, chiffres datés et sourcés,
  limites, liens, rien de privé, R12 : chaque nombre (`data-nombres`) cherché dans le fichier `data-source` du dépôt
  cadence quand il est à côté (CADENCE_REPO, ../cadence, ../../cadence ; sinon ignoré), pas de défilement latéral, texte du schéma ≥ 11 px et dans ses cadres à 390 et 1440 px. R8 : aucun morceau ni mot
  long du champ `origine` de `.cadence/demandes/D-2.json` sur la page. R16 : la Nouveauté du 19-11 suit la page.
- R17 : l'index lie la page par le titre d'une carte voisine de la carte cadence ; R18 : marge droite ≥ marge gauche
  de chaque libellé du schéma à 320, 390 et 1440 px.
- `frontend/tests/verite-site.test.mjs` R-L73 : section `/case-studies/pourquoi-cadence` sans cumul, chaque affirmation relevée.
- `frontend/tests/l74-contraste-accent.e2e.test.mjs` (1440 px) et `l74-contraste-accent-390.e2e.test.mjs` (lisent `dist`, ~3 min chacun) : `worstPixelContrast` compose la couleur du
  texte avec son alpha (et l'opacité des ancêtres) sur le pixel du fond ; un texte orangé marqué sans aucun pixel de
  glyphe reconnu fait échouer le test. Second test : liens « Case study » de `/case-studies/` (surface opaque) ≥ 4,5:1.
- `frontend/tests/l74-accent-opaque.test.mjs` : garde statique, aucune classe `text-claude/NN` (hors `hover:`/`focus:`).
- `frontend/tests/l21-revue-contenu.test.mjs` (module pur : rythme, retard, dates futures refusées, actualités
  datées et sourcées) et `l21-revue-contenu.e2e.test.mjs` (lit `dist` : bloc de revue de chaque page, actualités,
  contenus mis à jour, pas de débordement à 320/390, avertissement de retard dans le navigateur avec date simulée).
- `frontend/tests/l146-etude-revue.test.mjs` : chaque page revue a sa section d'étude ; source, résultat et code de chaque ligne contrôlés contre le relevé brut. Chaque actualité et chaque source de Learning publiée doit y avoir sa ligne.
- L56/L58/L59 suivent le relevé du 30-12 (étoiles, minimums de cache, modèles Claude 5.x).
- `frontend/tests/l88-cesure.e2e.test.mjs` et `l88-cesure-balayage.e2e.test.mjs` (toutes les pages ; lisent `dist`, ~3 min chacun) : oracle `tests/lib/coupures.mjs`, indépendant du
  script — chaque coupure dans un mot est relevée sur le rendu et le trait vérifié sur l'image (capture texte
  visible / texte transparent) ; permises sans trait : après un signe, avant ( _ . ~ / <, camelCase,
  lettres/chiffres. Fautes : sans trait, moins de 3 lettres d'un côté, césure d'un mot qui tient sur sa ligne,
  3 lignes à trait de suite. Toutes les pages à 320/390/768 px × texte 100 à 200 %, `<details>` ouverts, images
  chargées ; aucun U+00AD lisible, pas de défilement latéral ; aucune césure posée à 100 % de 390 à 1440 px (des <wbr> seulement là où la prod coupait sans trait) ; page
  rendue à son DOM servi au retour à 100 % ; h1 « alexgreensh/|token-optimizer » ; copie et arbre
  d'accessibilité sans U+00AD ; h1 ×2 à 200 % ; navigation interne (clic, ClientRouter).

## Analyse statique (L94, D-31)

- `analyse:` de `cadence.yaml` : deux outils, lancés dans `frontend/` via `scripts/avec-node.sh` — `eslint`
  (`eslint-json`, config `frontend/eslint.config.mjs` : typescript-eslint recommended, vue flat/essential, sonarjs
  recommended, plus les seuils de cadence) et `tsc` (`--noEmit`, config `frontend/tsconfig.json`). Pas de ruff : aucun
  Python. Les `.astro` ne sont pas lus par ESLint ; tsc a besoin de `.astro/` (build ou `npx astro sync`).
- Base figée par le lead (`cadence analyse --init`, `.cadence/analyse/*.json`) ; aucune correction de l'existant. Mesure
  du 25-11 : eslint 187 violations dans 70 des 135 fichiers lus (~7 s), tsc 0 erreur après build (~3 s).
- Changer un seuil ou une exclusion = lot `config: true` du plan.

- L107 (27-11) : catalogue Tools tested de `/case-studies/` (`src/data/tools-tested.ts`, fiches récentes dans `tools-tested-recents.ts`, ajoutées en fin de liste : `tools-tested.ts` a une taille gelée par l'analyse) — fiches impeccable
  (reject + watchlist), hallmark (skillify : inventaire avant/après d'une refonte) et agent-browser (reject + watchlist,
  mesure contre le MCP Playwright), placées avant Omnara (radar). Un outil testé après le relevé commun
  (`TOOLS_SURVEYED_AT`) n'a ni `stars` ni `lastPush` : ses étoiles sont citées dans la description, pour que l'en-tête
  « relevées le … » reste vrai. Aucune fiche publique ne nomme une machine, un chemin, un lot ou une demande interne, ni
  le compte pro (`tests/l107-outils-27-11.test.mjs`).

- L205 finance-tracker (30-11) : `/case-studies/finance-tracker/` gagne la section « Fin novembre 2026 · un relevé qui dit
  ce qu'il n'a pas pu faire » (titulaire à vérifier, choix réversible, échecs en français, carte Débits sans mois
  précédent), d'après les Nouveautés L202 et L203 de finance-tracker. Date de l'étude : 30 novembre ; la note garde le
  relevé du 21 novembre (97 Nouveautés, ~1 780 cas de test) tel quel : rien d'autre n'a été recompté. Décision : un
  rafraîchissement partiel ne réécrit que ce que ses livraisons rendent faux ou incomplet ; les montées de version
  livrées entre-temps (React, Vite, Tailwind, SDK, NestJS, Node) ne sont pas reprises (hors du lot). Test :
  `tests/l205-finance-tracker-titulaire-comparaison.e2e.test.mjs` (lit `dist`).
- L271 ol-companion (30-11) : `/case-studies/ol-companion/` gagne la section « Fin novembre 2026 · prochain adversaire,
  carte plus lisible, Mes carrières » (colonne du prochain adversaire L273, marqueurs de la carte L272 et L275, page
  FC Noobz « Mes carrières » L121), d'après les Nouveautés d'ol-companion ; les shas cités par la demande (b216fa2,
  96e906a, 4c91424) sont des commits de plan. Corrigés en place : zone cliquable « d'au moins 24 × 24 px », phrase des
  compositions (L269), football-data dans le schéma, les sources et « Sources citées » (classement). Date : 30 novembre ;
  la note garde le relevé du 22 novembre (≈ 1 950 cas de test) tel quel. Test :
  `tests/l271-ol-companion-carrieres-classement.e2e.test.mjs` (lit `dist`, balises retirées sans expression régulière).
- L277 ol-companion (03-12) : `/case-studies/ol-companion/` gagne la section « Début décembre 2026 · page Jeux vidéo
  de FC Noobz » (présentation de la page d'après la Nouveauté L25 du 11-10, puis L276 et L278 du 02-12 : Mises à jour
  sous Dernière sortie, colonnes alignées, une ligne Source par bloc, « source non relevée », nouvel onglet annoncé,
  plateformes dans les mots de la source, espace fine devant « : ») et la capture `05-jeux-video.png` (celle de la
  Nouveauté L278, son alt repris). Le sha 9ede71f cité par la demande est le rescellement d'un test ; la livraison
  visible est adb1f0e. Date de l'étude : 3 décembre ; relevés du 22 et du 30 novembre gardés. Dans la section, espaces
  insécables devant « : » et dans « » (pas de signe seul en bout de ligne à 390 px). Pas de version anglaise (page
  hors `TRADUITES`). Test : `tests/l277-ol-companion-jeux-video.e2e.test.mjs` ; dates mises à jour dans L37, L63, L271.
- L41 avatar-pandora (30-11) : `/case-studies/avatar-pandora/` gagne la section « Fin novembre 2026 · images des films,
  Pandora vivante, texte agrandi » (quatre puces par thème : images L17 puis L63/L64, effets L32 à L36 et menu L67,
  texte agrandi L69/L70/L73/L74/L78 et vidéos L47, parcours du codex : retours de fiche d'octobre, L29, L30), d'après
  les Nouveautés, le README et le plan d'avatar-pandora. Corrigé en place : « Aucune image tierce » (faux depuis L63/L64,
  20-11) dans le héros, la description, l'Architecture et les détails techniques. Date : 30 novembre ; le relevé du
  17 novembre (81 pages) reste daté. Les shas notés sur L41 qui sont des commits de plan (e424b70, 32993b0) ont été
  lus par leur lot (L29, L30). Test : `tests/l41-avatar-pandora-images-pandora-vivante.e2e.test.mjs` (lit `dist`, sans
  expression super-linéaire) ; l39 R3/R4 mis à jour.
- L84 (02-12) : fiche ECC (everything-claude-code) au catalogue Tools tested (`tools-tested-recents.ts`, en tête,
  verdict reject + watchlist, banc du 23-11) et étude Test bench `/case-studies/ecc/` (`caseStudyHref`), sur le modèle de
  ruflo : pourquoi, ce qu'on a testé, inventaire, agents sans mesure, verdict, 3 leçons (écho de cadence v1 avec lien
  vers `/case-studies/pourquoi-cadence/`, verdict « non concluant » chiffré, banc qui départage), watchlist à 4
  conditions (`data-condition`). Décisions : testé après le relevé commun, donc ni `stars` ni `lastPush` (étoiles et date
  dans la description, comme les fiches du 27-11) ; tout nombre affiché doit figurer dans la liste relevée du rapport
  (`tests/l84-ecc.e2e.test.mjs`) ; une liste rendue par `map` finit chaque `<li>` par une espace, sinon la césure (L88)
  voit « défaut✓ » comme un bloc insécable. Section `/case-studies/ecc` ajoutée à `docs/verite-site.md`.

- L122 (02-12) — catalogue Outils testés (`/case-studies/#outils-testes`) : fiches vercel-labs/skills (tested, adopt
  conditionnel), vercel-labs/ui (tested, reject + watchlist), vercel-labs/agent-desktop (tested, reject + watchlist) et
  vercel-labs/native (browsed, groupe « Sur le radar », reject hard), en tête de `tools-tested-recents.ts`. Étoiles du
  jour du banc dans la description, pas de `stars`/`lastPush` (badge daté du relevé commun du 22-11). Rien de privé :
  ni machine ni nom d'app non publiée (l'app Windows WPF reste « notre app Windows de bureau »). Tests :
  `tests/l122-outils-vercel-labs.test.mjs` (fiches) et `.e2e` (groupe de chaque carte dans dist) ; ligne « ok » dans
  `docs/verite-site.md` ; RELEVE de L56 étendu aux quatre ids.

- L123 (02-12, revue de code F1) : les tests m5 et m6 de `tests/l85-espacements-texte.e2e.test.mjs` mesurent avec
  Inter chargée (`ouvrir(…, { policesWeb: true })`, même attente que `openPage` de `tests/lib/mesure-barre.mjs`,
  échec si Inter n'est pas chargée) ; m6 passe par `ecartsMonotonie`, qui refuse une suite sans aucune largeur en
  barre (test vide). Les tests L85/t1 gardent les polices bloquées. Rouges sur 2222b70, verts sur L123.

- L89, 2e passe (03-12, revue UX M1, absorbe L129) — recherche de `/learning` : chaque fiche de `src/data/learning.ts`
  porte des `alias` (anciens termes anglais retirés par la francisation : llm, evals, patterns, tooling…), lus par la
  recherche, jamais affichés. Comparaison commune `src/lib/recherche.mjs` (`correspond` : sans casse, sans accent,
  trait d'union = espace, insécables = espace). « repo », « tag », « issue » ne décrivaient aucune fiche (mots de
  l'encadré et du libellé) : pas d'alias. Liste des cartes : `ul[data-catalogue-sources]`. L'encadré de /learning
  vouvoie (« Proposez-la par un ticket »), comme /videos. Tests : `l89-recherche-alias(.e2e).test.mjs`.

- L130 (03-12) — filtres de `/videos` (`VideosCatalog.vue`) : la coche des pastilles « Chaîne »/« Vidéo » est toujours
  rendue, `invisible` à l'état inactif (sa place est réservée : cocher ne pousse aucun voisin). 2e passe (tests
  seulement) : `tests/l91-videos-redaction-filtres.e2e.test.mjs` mesure x, y, largeur, hauteur de tous les filtres
  visibles à 320, 390 et 1280 px, après le cochage ET le décochage, puis en enchaînement sans rechargement (cocher A,
  cocher B, décocher A, les 12 paires) ; à chaque étape : aucun défilement horizontal, et coche vue ⇔ pastille active
  (visibility, opacité cumulée, ≥ 8 px, dans la pastille, trait ≠ fond). Tombe sur : coche en v-if, coche jamais
  visible, coche toujours visible, débordement à 320 px avec un filtre actif.
- L130, porte rouge (03-12) : sur cette machine (nœud Kubernetes, `veth` qui naissent et meurent), Chromium coupe
  parfois une REQUÊTE de la page (`net::ERR_NETWORK_CHANGED`) sans faire échouer `goto` : l106 mesurait une page sans
  CSS (Times New Roman, marge de 8 px). `reprendreGoto` (`tests/lib/e2e-dist.mjs`, exporté) relance aussi la navigation
  quand une de ses requêtes est coupée (trois essais au plus ; toute autre erreur ne relance rien), et attend la page
  d'erreur de Chromium avant de relancer une navigation coupée. Test : `tests/l130-reprise-coupure.e2e.test.mjs`
  (coupure simulée par `route.abort('failed')`, motif passé en paramètre).

- L101 (04-12) — Tools tested : fiche unslop (heydamir/unslop) dans `src/data/tools-tested-recents.ts`, après
  OpenJarvis, groupe « Testé », d'après la note de test du 25-11 (date, ce qui marche, ce qui contredit nos règles,
  4 signes jugés intéressants, verdict skillify). Comme tout outil testé après le relevé commun du 22-11 : étoiles et dates du jour
  du test dans la description, ni `stars` ni `lastPush` (pas de badge ★ / « Dernier push » daté du 22-11 ; R2 de
  `tests/l56-verite-outils.e2e.test.mjs` la liste à `[undefined, undefined]`). Pas d'étude de cas (rien installé, la
  note n'en justifie pas). Insécables ` ` dans la fiche entre nombre et « k » et dans les guillemets : le site ne
  lie globalement que la ponctuation haute (L92) ; guillemets et unités ne le sont pas ailleurs (hors lot).
  Tests : `tests/l101-unslop.test.mjs`, `tests/l101-unslop.e2e.test.mjs`.
- L101, 2e passe (04-12, revue r1) : la fiche ne dit plus les 4 signes « repris » dans cadence ni une mesure en cours :
  leur reprise a été proposée le 25-11 puis écartée le 29-11 faute de gain mesuré, rouverte si le problème se présente
  (aucun numéro de lot cité). Décision en tête de fiche (« Verdict : skillify : … »). Définition de « Testé » sur
  `/case-studies/` : passé au banc avec un protocole, étude de cas seulement quand le test a appris du durable (unslop,
  impeccable, hallmark n'en ont pas). Tests : verdict en tête, formulation juste exigée et l'ancienne refusée, une seule
  carte unslop dans « Testé », définition de « Testé » (`l101-unslop.e2e.test.mjs`).

- L133, 3e passe (04-12, revue Codex) — typographie des fiches Tools tested (`tests/l133-insecables-fiches.test.mjs`,
  détecteur `ecartsInsecables`) : le code est découpé comme au rendu (`splitCode` de `src/lib/inline-code.mjs`, une
  apostrophe « We`re » reste de la prose) et ne doit contenir aucune insécable ; les URL en clair sont masquées et ne
  doivent pas en contenir. Refusés : unité collée (« 95% », « 5h », « 0.22s »), point décimal quel que soit le suffixe
  (sauf version : v3.1.1, 3.7-alpha, FSL-1.1, ou après Apache/CC BY/Opus/Sonnet/React/Zig… ; « à la 1.0 » s'écrit
  « à la v1.0 »), « $ » devant le nombre (« 0,10 $ environ »), milliers sans séparateur dès 4 chiffres (libres : années
  1900-2099, ports, RTX 5090) ou séparés par U+202F, signe collé au mot qui suit (« Noté:« », « vraiment!) »), espace
  sécable avant l'insécable. Études drona23 et claude-mem : « 6,1 k étoiles », « 106 k étoiles » (voir la 4e passe).
- L133, 4e passe (04-12, revues Claude r3 et Codex) — nombres à la française dans TOUTES les études de cas
  (`/case-studies/` et ses 25 pages) : « 6,1 k étoiles », « 106 k étoiles », « ~10 000 $/an », « 10 $ / mois », « 47 €/mois »,
  « 4,7 s », « 97,9 % », « 14 h », « 22 h 45 » (comme `format-date`), « 31 363 lignes » ; plus de « ★ » ni de « stars » dans
  la prose (evatosorus : « espèces vedettes »). `chiffreDate` groupe les milliers (`milliers` d'`etude-fraicheur.mjs` :
  « 16 692 lignes », « 1 536 pages »). Étude cadence : « la v1.62 », « versions v1.8 à v1.36 », en français ET en anglais.
  Décisions : le détecteur vit dans `tests/lib/typo-fr.mjs` (`ecartsInsecables` pour les fiches, `ecartsFormatAnglais`
  pour les pages, `prosePage` = titre + description + `<main>` sans code ni schéma) ; les pages ne sont gardées que sur
  le FORMAT des nombres — leurs insécables de guillemets, de « : » et d'unités (≈ 450 écarts relevés) restent hors lot ;
  les diagrammes Mermaid ne sont pas touchés ; une citation littérale d'un tiers se marque `<span data-texte-tiers>`
  (trois sur ces pages, liste fermée par le test) ; une valeur de configuration va dans `<code>`. Restent libres :
  versions après un nom de produit listé (`VERSIONNES`, sinon écrire « v3.5 »), ports et codes (« TCP 5701 »,
  « erreur 1033 »), références de matériel, largeurs en pixels (« 1440 px »), années reconnues à leur contexte
  (« 2026 lignes » est une quantité). Trous de la garde fermés, un cas chacun : « 0.65. », « 0.65-0.75 », « Vue 3.5 »,
  « 6,000 », « 2026 lignes », deux espaces avant l'unité, insécable au bord d'un extrait de code, URL altérée (avec ou
  sans schéma), ponctuation après une URL, « «⍽ oui ⍽» », « €0,10 » ; injections rejouées sur les vraies fiches.
  L18 : « rendez-vous » n'est plus exempté d'office — seul le nom précédé d'un déterminant passe (« un rendez-vous ») ;
  « Rendez-vous sur la page. » et « Rendez-vous pris. » sont comptés. Tests : `l133-insecables-fiches.test.mjs`,
  `l133-etudes-format.e2e.test.mjs` (lit `dist`) ; mis à jour pour les nouvelles formes : l56 (R6), l38 (légende AIS),
  l39, l57, evatosorus-l41 (« 1 536 pages »).

- L137 (05-12, passe qualité de décembre, D-31) — sans changement de comportement : `src/lib/plan-public.ts` (motifs
  d'un titre public en table `TITLE_RULES`, première règle enfreinte = motif ; regex de fichier en deux, `FILE_CODE` et
  `FILE_WEB`) ; `src/lib/cesure.mjs` découpé en trois modules, un seul script servi (Vite les réunit) :
  `cesure-texte.mjs` (règles sur le texte seul, sans DOM : `bornesDeNom`, `frontiereDeSyllabe`, `positionDeRepli`,
  `sansBords`), `cesure-signes.mjs` (relevé des signes seuls sur une ligne, `rectsDe`, `EXCLUS`), `cesure.mjs` (passe,
  pose, installation). `tests/lib/coupures.mjs` : seulement `debut ??= k` (ses deux fonctions sont sérialisées par
  `page.evaluate` : toute aide interne allonge la fonction gelée). Mesure : eslint 175 → 149, tsc 0 ; HTML de `dist`
  identique hors nom haché du script. Base à abaisser par le lead (`cadence analyse --ecrire`).
  Tests : `plan-public.test.mjs` fige motifs, ordre et extensions ; `l121-tiret-cadratin.e2e` charge les trois
  modules par URL blob: ; `l88-cesure-regles` importe `cesure-texte.mjs`.

## Veille mensuelle des outils (L53, 30-12)

- Rapport daté `docs/veille-outils/<jour>.md` (jour = `TOOLS_SURVEYED_AT`) : tableaux « Relevé » (49 outils),
  « Motifs revérifiés chez l’éditeur » (champ fixe `motif` : `réécrit` | `hors motif`, source citée) et « Textes
  relus » (fiche, étude, encart : une empreinte chacun). Lus par `frontend/tests/lib/veille-outils.mjs` (format strict).
- Décision : un motif de verdict est relu chez l'éditeur ou dit non relu (nombre au rapport et dans l'encart de
  revue) ; constat « inchangé » = valeur réservée, seule. Un texte relu qui change fait rougir
  `tests/l53-motifs-editeurs.test.mjs` : relire la source, puis reporter la ligne de
  `cd frontend && ../scripts/avec-node.sh node tests/lib/veille-outils.mjs`. L'index des études n'a pas d'empreinte.
- « Manquait au test », « venu depuis » : ouvrir le code ou le CHANGELOG à l'étiquette de la version testée avant de
  l'écrire, et l'inscrire au rapport (section « Au test » et « depuis »).
- Reste ouvert : claude-context (skip) et ccproxy (reject + watchlist) gardent leur verdict sans essai local.

- L144 (30-12, livre de bord relancé) — sept entrées W51 à W45 dans `frontend/src/data/livre-de-bord-2026-w45-w51.ts`
  (seuil de 400 lignes), dépliées en tête de `livre-de-bord.ts`, liens communs dans `livre-de-bord-sources.ts` ; pas de W52
  (aucun fait dans les sources). `tests/l144-livre-semaines.test.mjs` porte la table semaine → carte → verdict, comparée au
  champ `verdict` du catalogue ; `l144-livre-dix-entrees.e2e` mesure le sommaire à 390 et 1440 px, avec et sans barres
  classiques. La suite des semaines se déduit des données (`weekGaps` de `lib/livre-de-bord.ts`) : ajouter la semaine
  suivante en tête ne touche ni R6 ni l144 ; elle refuse aussi une semaine mal écrite ou inexistante (« 2026-W54 ») ; le contrôle de chemins de l144 voit un chemin absolu hors des rubriques de `src/pages` ; une semaine sans fait se déclare dans `SEMAINES_SANS_FAIT` (`livre-de-bord.ts`),
  sinon R6 la compte comme un trou. Texte des entrées : le fait daté de la version citée, sans « tous », « chaque », « jamais ».

- L150 (30-12, durée de la porte) — `tests/lib/e2e-dist.mjs` : un navigateur et un serveur par fichier (`setupBrowser`),
  `pageStable` (page au repos ; relance si le réseau coupe une requête après `load`, `geste` rejoué). Balayages :
  `tests/lib/de-front.mjs` (4 pages de front). Coupés en deux : l74 (`lib/accents.mjs`), l88 (`lib/cesure-pages.mjs`),
  page-hero (`lib/page-hero.mjs` ; un module de `lib` ne déclare aucun test, sinon la porte rejoue un fichier vide).
  Mesures par fichier : `docs/mesures/l150/`.
- L150, correction de revue (30-12) — un test qui lit l'horloge par défaut attend `HORLOGE_PAR_DEFAUT`, jamais
  `ETATS_REVUE['à jour']` en dur : la suite se rejoue aussi avec `CCC_ETAT_REVUE='en retard'` (README).
  `l150-etats-horloge.test.mjs` rejoue dans chaque état, sans Chromium, les deux tests de
  `l150-navigateur-partage.e2e` qui lisent l'horloge (pas le troisième) : `lib/faux-navigateur.mjs`, vraie horloge,
  faux contextes, jour « réel » des fausses pages décalé de 400 jours (une page sans horloge se voit même un jour de revue). Décision : le code de L150, resté hors de main,
  a été repris par cherry-pick (trois commits) avant la correction ; mineurs et « à suivre » de la revue laissés.
- L152 (30-12, suites de la revue de L150) — `l150-navigateur-partage.e2e` : le second test, lancé seul par son nom,
  joue d'abord les traces du premier dans un sous-test ; `l150-etats-horloge` rejoue chacun des deux seul. Le rapport
  `docs/mesures/l150/rapport.md` ne dit plus la cible des 5 min atteinte : manquée à 3 passages `fin` sur 5, pistes
  (fusion, lecture de fichier, largeurs) ouvertes, non mesurées ; `l152-rapport-l150.test.mjs` compte sur `passages.txt`.
- L156 (31-12, suite de la revue de L153) — `l153-rapport.test.mjs` lit le bloc « releves » de
  `docs/mesures/l153/rapport.md` avec les mêmes champs en LF et en CRLF. Aucun écran ni rapport touché.
- L158 (31-12, suite de la revue de L155) — `docs/mesures/l155/porte.sh` compare le code au commit de départ et lit le
  contenu des fichiers non suivis ; `.cadence/` en est exclu : un commit de plan seul ne fait plus refuser la mesure.
- L159 (31-12, suite de la revue de L158) — `docs/mesures/l155/porte.sh` ne prend plus sa propre sortie gardée dans le
  dépôt (`>`, `>>`, `2>`, `| tee`) pour un code changé : le fichier est trouvé par les descripteurs ouverts (`/proc`), pas
  par son nom ; tout autre fichier compte toujours. Aucun écran touché.
- L160 (01-01-2027, suite de L157) — porte mesurée sur `dark-blue` par `docs/mesures/l155/porte.sh` : médiane 3 min 55,
  trois passages verts (`docs/mesures/l160/porte.txt`, `docs/mesures/l160/rapport.md`). Décision, selon la règle du plan :
  sous 5 min, durée acceptée, le chantier fusion / lecture de fichier / largeurs n'est pas ouvert. Aucun écran touché.
- L161 (01-01-2027, suite des revues de L160 et L68) — qui peut lancer la mesure de la porte : champ fixe `lanceurs-porte`
  (une ligne de commentaire, la même dans `CLAUDE.md`, `docs/mesures/l155/porte.sh` et son `rapport.md`), seul comparé
  par le test ; la phrase autour se reformule librement. Contrat de L68 : points 57 et 58 dits non faits, l'étude n'a
  jamais contenu la commande exacte ni le sha des fronts (`frontend/tests/contrats.test.mjs`). Aucun écran touché.
