# Attendus QA — claude-code-codex

Site statique Astro : aucun appel API de données. Les `api:` ne portent que sur les ressources de la page.
Tiré de la QA prod du 05-10 (brouillon du qa-reviewer, corrigé : accents, valeurs figées remplacées par des règles).

## *
shows: <meta name="version"> égal au sha court livré ; un h1 non vide ; navigation avec Démarrer, Atelier IA, Théorie, Écosystème, Case studies, Guides, Ressources, Nouveautés
never: erreur affichée, "undefined", "NaN", "[object Object]"
api: toutes les ressources same-origin en 2xx, corps non vide
390 : document.documentElement.scrollWidth == clientWidth (pas de défilement latéral)

## /
shows: h1 "Un codex pour comprendre, utiliser et builder avec Claude Code" ; le sur-titre ; le média de fond (vidéo ou image) chargé

## /about/
shows: h1 "Vibe coded with Claude Code" ; sur-titre sur pastille sombre (contraste ≥ 4,5:1)

## /start/
shows: h1 commençant par "Tu viens d'installer Claude Code" ; sur-titre sur pastille sombre ; contenu long (au moins 10 000 caractères de texte)

## /nouveautes/
shows: h1 "Ce qui a changé" ; au moins 1 entrée datée, la plus récente en tête ; chaque capture chargée (naturalWidth > 0) ; un bouton "Copier le lien" par entrée
never: "Aucune nouveauté" tant que docs/nouveautes/ contient des entrées

## /plan-de-travail/
shows: h1 "Ce qui se prépare" ; compteurs « N prévus » / « N livrés » égaux au plan publié ; sections En cours, Prévu, Récemment livré
may be empty when: la section "En cours" (message "Rien en cours pour l'instant")
never: identifiant de lot (Lnn), note ou verdict privé, titre brut d'un lot

## /case-studies/
shows: un lien /case-studies/<slug> par étude publiée ; le nombre d'apps du h1 égal au nombre de cartes d'apps

## /case-studies/maritime-atlas/
shows: toutes les images chargées (naturalWidth > 0) ; à 390 px, blocs de code contenus dans la page (pas de défilement latéral)

## /case-studies/cadence/
shows: chaque schéma rendu (svg présent), dont « Le lead et ses créneaux » et « Une mémoire en fichiers » ; texte SVG ≥ 11 px rendu à 390 px ; la bande cadence-hud chargée (naturalWidth > 0) et datée du 8 octobre 2026 ; liens vers le dépôt github.com/Sylad/cadence et le paquet npm @sylad/cadence

## /case-studies/ecc/ /en/case-studies/ecc/
shows: « Mis à jour le » égal à la date du dernier changement du texte de l'étude (à ce jour 2 décembre 2026, L125) ; titre de section des leçons « Ce qu'ECC enseigne (3) », autant de leçons que le nombre entre parenthèses
never: « Leçons à reprendre » tant qu'une leçon y est dite « retenue, puis écartée » (QA de L84, 02-12)

## /case-studies/aetherwx-encyclopedia/
shows: chaque schéma rendu (svg présent) ; texte SVG ≥ 11 px rendus à 390 px (et à 360 px) : un schéma trop large défile dans son cadre au lieu d'être réduit ; la page ne défile pas latéralement

## /learning/ /theory/ /ecosystem/ /atelier-ia/ /videos/ /k8s-for-java-developers/ /argocd-k8s-pour-les-nuls/ /cloudflare-pour-les-nuls/
shows: h1 non vide ; contenu non vide (au moins 4 000 caractères de texte) ; liens sortants avec un href réel

## /ecosystem/ — nouveautés à tester (L35)
shows: section « Nouveautés à tester » (`[data-a-tester]`) ; un bloc par flux, `[data-flux="github-anthropics-skills"]` et `[data-flux="github-mcp-servers"]`, chacun avec « Dernier relevé le <date> · <n> … », la date étant le jour du dernier passage du batch noté dans frontend/src/data/feeds/derniers-releves.json (sans passage noté : « Dernière nouveauté relevée le <date> · <n> … », sans élément : « Aucun relevé pour l'instant » et « Rien à montrer. ») ; au moins une entrée tant que le flux des skills a un élément hors catalogue, chacune avec un lien « Voir <nom> sur GitHub » identique à une `url` de frontend/src/data/feeds/ et « relevé le <date> » ; un bloc sans nouveauté dit « Tout ce qui a été relevé est déjà au catalogue. » ; à 390 px, aucun défilement latéral
never: « Dernier relevé le » daté d'un fetchedAt (date de la dernière nouveauté, pas du relevé) ; une entrée déjà au catalogue (même lien source ou même nom) ; un lien qui ne vient pas d'un flux ; un bloc vide sans message ; un en-tête YAML brut (`---`, `name:`) dans un extrait
Test : `tests/l35-nouveautes-a-tester.test.mjs`, `tests/l35-dernier-releve.test.mjs` et `tests/l35-nouveautes-a-tester.e2e.test.mjs`.

## /<route inexistante>/
shows: statut 404 (livré par L28) ; h1 « Cette page n'existe pas » ; un lien « Retour à l'accueil » vers /
never: la page d'accueil servie à la place (constat du 05-10, corrigé par L28)

## /en/<route>/
Toute adresse du site existe aussi sous /en/ (L108, L112). Sur ces pages, la navigation de la règle `*` se lit en anglais : Get started, AI workshop, Theory, Ecosystem, Case studies, Guides, Resources, What's new.
shows: statut 200 pour la jumelle /en/ de chaque page française construite ; `<html lang="en">` ; une page non traduite (absente de `TRADUITES`, frontend/src/lib/langues.mjs ; à ce jour toutes sauf /en/case-studies/cadence/) affiche le bandeau « Not translated yet. » (`[data-non-traduite]`, en tête de main) et son texte français dans `<div lang="fr">` (`[data-contenu-fr]`), canonique vers la page française ; une page traduite (/en/case-studies/cadence/) a son texte anglais, sans bandeau ; un seul contrôle de langue visible (`[data-selecteur-langue]`), dans la barre du haut à 1440 px, en tête du menu ouvert sous « Language » à 390 px (masqué hors menu), qui mène à la même adresse dans l'autre langue (/x/ ↔ /en/x/, dans les deux sens, au clic) ; liens de la barre et du pied de page sous /en/, ceux qui mènent à une page restée en français avec `hreflang="fr"`
never: un sélecteur de langue dans main ou dans le corps d'une page ; un second contrôle de langue visible ; un lien /en/ de la barre, du pied ou du contrôle de langue en 4xx ; un lien de la barre ou du pied qui ramène hors de /en/ ; le bandeau « Not translated yet. » sur une page française ou sur une page traduite ; une page /en/ qui redirige vers la page française au lieu d'être servie
Tests : `tests/l112-langue-globale.e2e.test.mjs`, `tests/l108-langues.e2e.test.mjs`, `tests/l111-barre-anglaise.e2e.test.mjs`, `tests/l118-attendus-en.test.mjs` (cette section). Vécu : QA de L112 (28-11), 82/82 pages conformes aux deux largeurs.

## /en/learning/ /en/videos/
shows: libellé du champ de recherche en anglais, marqué `lang="en"` (« Search sources (author, topic, keyword) », « Search channels or videos (author, topic, keyword) ») ; sur /learning/ et /videos/, le libellé français inchangé ; à 320 px, texte à 200 %, le libellé tient dans sa colonne
never: Rechercher
Le reste de /en/* peut citer « Rechercher » : /en/ecosystem/ (ses champs, page non traduite) et /en/nouveautes/ (texte des entrées). Tests : `tests/l135-recherche-anglaise.e2e.test.mjs`, `tests/l124-learning-320.e2e.test.mjs` (L135).

## /en/<route inexistante>/
shows: statut 404 (dist/en/404.html, servi par Cloudflare Pages sous /en/) ; `<html lang="en">` ; h1 « This page does not exist » ; un lien « Back to the home page » vers /en/ ; le contrôle de langue de la barre mène à l'accueil français /
never: la 404 française servie sous /en/ ; la page d'accueil servie à la place

## Règle transverse — schémas
Texte SVG ≥ 11 px à 390 px : mesuré rendu (taille de police × largeur rendue du svg ÷ largeur du viewBox), jamais lu dans le source. Tout schéma, Mermaid compris, qui ne tient pas à cette taille défile dans son cadre.

## Règle transverse — schémas Mermaid (L66)
Toute page qui porte un schéma Mermaid : chaque figure contient son svg une fois le schéma à l'écran (`client:visible`) ; nulle part dans la page (figures, bas de `<body>`, texte des svg compris) « Parse error on line », « Lexical error on line », « Syntax error in text » ni « render failed » ; aucune erreur console `[MermaidDiagram]`. Vécu : QA de L38 (03-11), « Parse error on line 32 » à la place du schéma de /case-studies/jobmail-assistant/. Test : `tests/l66-mermaid-rendu.e2e.test.mjs` (toutes les pages construites).
