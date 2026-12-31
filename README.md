[![Live demo](https://img.shields.io/badge/Live-claude--code--codex--25m.pages.dev-D97757)](https://claude-code-codex-25m.pages.dev)
[![Built with Claude Code](https://img.shields.io/badge/Built%20with-Claude%20Code-D97757?logo=anthropic&logoColor=white)](https://claude.com/claude-code)
[![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)](https://astro.build)
[![Vue 3](https://img.shields.io/badge/Vue-3-42b883?logo=vue.js&logoColor=white)](https://vuejs.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

# claude-code-codex

> Codex non-officiel sur Claude Code, l'écosystème Anthropic et la collab IA × dev.

Site fan-made, mis à jour chaque semaine via un job GitHub Actions qui scrape
les sources publiques, résume les nouveautés via Claude Sonnet, et commit
sur `main` — Cloudflare Pages rebuild auto.

100% du code écrit en pair-programming avec Claude Code. Aucune affiliation
officielle avec Anthropic.

## Pages

| Page | Sujet |
|------|-------|
| `/start` | **Démarrer** — Claude Code pour les vrais débutants. Pas de jargon, 7 sections progressives, exemples copy-pastable. La porte d'entrée du site. |
| `/theory` | Comment Claude Code fonctionne sous le capot — architecture agentique, context window, sessions, hooks, slash commands, MCP, skills, agents SDK · bloc de revue du contenu |
| `/ecosystem` | Catalogue triable des plugins, MCP servers, skills officiels Anthropic et SDKs, puis **Actualités de l'écosystème** : nouveautés retenues par la veille, la plus récente en tête, chacune datée (publication ou relevé) et sourcée (`frontend/src/data/veille-ecosysteme.mjs`), puis **Nouveautés à tester** : les skills d'anthropics/skills et les serveurs MCP de modelcontextprotocol/servers relevés par le batch hebdomadaire et absents du catalogue, avec leur lien, leur résumé et la date du dernier relevé de chaque flux (lus au build dans `frontend/src/data/feeds/`, voir [le batch](#mise-à-jour-hebdo)). Porte le bloc de revue du contenu (voir [Revue du contenu](#revue-du-contenu)) |
| `/case-studies` | 7 deep-dives d'apps perso construites en pair-programming + récits transverses (K8s migration overnight, AetherWX encyclopedia, **Cadence** — la méthode de travail, ses chiffres mesurés et ses échecs, illustrée par trois schémas SVG (plan relié aux commits, parcours d'un lot, chaîne du livreur ; les schémas Mermaid, comme ceux de l'étude AetherWX, gardent un texte rendu à 11 px ou plus à 360–390 px et défilent dans leur cadre quand ils sont plus larges que l'écran) lisibles en thème clair et sombre — composants `Schema`, `StepChain` (description accessible du svg composée des étapes : titre, détail, qui), `Callout` —, `/case-studies/cadence`, et **Pourquoi cadence** — les cinq besoins qui l'ont fait naître, sa définition en une phrase, les preuves chiffrées du banc A/B, chacune datée et sourcée dans le dépôt cadence, et ce que les mesures ne prouvent pas, `/case-studies/pourquoi-cadence`) + section **Tools tested** (RTK adopté, Ruflo rejeté+8 leçons, code-review-graph adopt-conditional) ; la liste des outils testés porte le bloc de revue du contenu |
| `/en/…` | **Le site en deux langues** : chaque page existe aussi sous `/en/`. Une page traduite (adresse dans `TRADUITES` de `frontend/src/lib/langues.mjs`, à ce jour `/case-studies/cadence/`) y a son texte anglais, avec les mêmes chiffres, dates et sources ; les autres y sont servies par la route générale `frontend/src/pages/en/[...page].astro` : texte français marqué `lang="fr"` (titre de la page compris), bandeau « Not translated yet. », canonique vers la page française, aucun `hreflang` alternatif. **Un seul contrôle de langue, dans la barre du haut** (`Navbar.vue` ; sur téléphone en tête du menu) : il mène à la même page dans l'autre langue, depuis la page introuvable à l'accueil de l'autre ; aucun sélecteur dans les pages. Libellés de la barre et du pied : `frontend/src/lib/libelles-site.mjs`, un dictionnaire par langue. Page introuvable anglaise : `dist/en/404.html`. **Traduire une page** (contenu partagé, jamais une copie de la mise en page) : 1. déplacer sa mise en page dans `frontend/src/components/pages/<Page>.astro`, qui reçoit `langue` ; 2. ses textes courts dans un dictionnaire par langue, ses textes longs dans `frontend/src/contenus/<page>/fr.ts` et `en.ts`, mêmes clés (modèle : `etude-cadence/`, dont `en.ts` se conforme au type du français par `satisfies`) ; 3. réduire `src/pages/<page>.astro` et `src/pages/en/<page>.astro` à une enveloppe `<Page langue="fr|en" />` ; 4. ajouter l'adresse à `TRADUITES`. Règle : une page française traduite qui change → son texte anglais change dans le même lot (`frontend/tests/l112-contenu-partage.test.mjs` : enveloppes seules sous `src/pages/en/`, enveloppes et `TRADUITES` qui se répondent, mêmes clés fr/en à toute profondeur ; `l112-langue-globale.e2e`, `l108-langues*` : nombres, liens externes et captures, pas les phrases sans chiffre) |
| `/atelier-ia` | L'atelier IA perso — quels outils (Claude Code, Codex…), quels rôles, quelles frontières |
| `/k8s-for-java-developers` | **Guide** — introduction Kubernetes pour dev Java, du jar au pod |
| `/argocd-k8s-pour-les-nuls` | **Guide** — bible ArgoCD + K8s : pourquoi tant de YAML, GitOps, incidents vécus maritime-atlas |
| `/cloudflare-pour-les-nuls` | **Guide** — tunnel, DNS, Zero Trust Access pour homelab, raconté via la panne 1033 vécue (3 semaines) |
| `/learning` | **Preview RSS live** (Simon Willison, Anthropic, Human Coders FR filtré sur Claude/MCP) + catalogue curé de blogs et podcasts · bloc de revue du contenu |
| `/videos` | Chaînes YouTube EN/FR spécifiques Claude Code, filtrables par langue/officiel · bloc de revue du contenu |
| `/about` | Genèse du site, stack technique, crédits IA (Claude Code + openart.ai) |
| `/nouveautes` | Journal des évolutions visibles du site, la plus récente en premier (pastille sur le lien quand il y a du neuf) |
| `/plan-de-travail` | Ce qui est en cours, prévu et récemment livré — titres publics du plan `.cadence/raf.yaml`, générés au build ; le titre de la Nouveauté d'un lot visible (≤ 80 caractères, aucun nom de technique) est vérifié dès la vague par `frontend/tests/l62-titres-publics.test.mjs`, non plus seulement au build après `raf done` |
| `/livre-de-bord` | Livre de bord du développement avec l'IA : une entrée par semaine (appris, fabriqué, testé) et, en plus, des entrées thématiques (champ `theme`, rubriques titrées à part ; la première, du 30-10, commente une vidéo à la lumière de nos dépôts), liens vers cadence, la chaîne de cette vidéo, études de cas et Tools tested. Une entrée peut porter un `schema` et chaque élément une `illustration` (identifiants de `frontend/src/data/livre-de-bord-schemas.ts`, inconnu = build en échec) ; un `texte` se découpe en paragraphes par une ligne vide (l'entrée thématique du 30-10 : schéma de la boucle vérifier plutôt que croire, une illustration par épisode) ; au téléphone, un schéma prend toute la largeur de l'écran, par marges négatives et non en `100vw` (la page ne défile pas de côté avec une barre de défilement classique), pour que son texte soit rendu à 11 px ou plus jusqu'à 360 px ; la boucle de reprise part de la QA et sa légende cite la revue et la QA). Contenu dans `frontend/src/data/livre-de-bord.ts` (semaines 45 à 51 de 2026 dans `livre-de-bord-2026-w45-w51.ts`, liens communs dans `livre-de-bord-sources.ts` ; une semaine sans aucun fait n'a pas d'entrée et se déclare dans `SEMAINES_SANS_FAIT`), filtré au build (rien de privé) |
| `/ce-qu-on-apprend` | Ce qu'on apprend : les leçons des 30 derniers jours (règle, quand, mécanisme, chiffre), lues dans `frontend/src/data/lecons.json`, produit chaque lundi (voir « Leçons du lundi ») |
| `/404` | Page « introuvable » (`frontend/src/pages/404.astro` → `dist/404.html`) : Cloudflare Pages la sert avec le **statut 404** pour toute adresse inconnue (sans 404.html à la racine, Pages renverrait l'accueil en 200). Lien vers l'accueil et quatre pistes, `noindex`, sans URL canonique ; aucun repli `/* /index.html 200` dans `_redirects` (`frontend/tests/l28-page-404.e2e.test.mjs`) |

## Stack

- **Frontend** — Astro 7 (statique pur)
- **UI** — îlots Vue 3 + Tailwind 4 (+ tw-animate-css), icônes Lucide, schémas Mermaid 12
- **Hosting** — Cloudflare Pages
- **Batch** — GitHub Actions cron hebdo (`scripts/batch-update.ts`, TypeScript lancé par tsx)
- **LLM** — Anthropic SDK (`claude-haiku-4-5` pour les résumés FR 140 chars)

## Skills custom inclus

Le repo contient trois skills réutilisables (copier dans `~/.claude/skills/`
pour les avoir sur tous tes projets) :

| Skill | Usage |
|-------|-------|
| `/sparc` | Workflow structuré 5 phases (Specification → Pseudocode → Architecture → Refinement → Completion) pour features algo lourdes |
| `/skillify` | Méta-skill qui transforme une idée externe (concept Ruflo, blog, paper) en skill Claude Code custom — la procédure inverse de "j'installe l'outil entier" |
| `/save` | Capture les learnings d'une session dans la bonne maison : memory note, sub-agent, skill, hook, ou CLAUDE.md addition |
| `/update-rtk-stats` | Refresh les stats RTK affichées sur `/case-studies` (depuis `rtk gain --format json`) |
| `/test-tool` | Évalue un outil tiers Claude Code via le protocole 8 étapes (snapshot → install → diff → verdict → cleanup) et publie le verdict dans le catalogue Tools tested + case study si lessons riches. La fiche porte `verdict` (badge de la carte : `adopt`, `adopt-conditionnel`, `skillify`, `reject-watchlist`, `reject`, `reject-hard`, `skip` ; avec une étude liée, celui de sa Décision) et, pour un banc postérieur au relevé commun, `releveBanc` (étoiles et dernier push du jour du banc, voir plus bas) |

Voir `.claude/skills/<name>/INSTRUCTIONS.md` pour les détails d'installation.

## Développement local

```bash
nvm use            # Node 22.23.4+ (Astro 7)
cd frontend
npm install
npm run dev        # http://localhost:4321
npm run build
npm run audit      # lisibilité du site construit : pages « mur de texte » à reprendre
```

L'audit de lisibilité (mots, schémas, images, plus long bloc sans intertitre par page) est décrit, avec son dernier résultat, dans [`docs/audit-lisibilite.md`](docs/audit-lisibilite.md).

La relecture de vérité du site (affirmations datées ou chiffrées classées faux / dépassé / non sourcé / ok, page par page, sans réécriture) est dans [`docs/verite-site.md`](docs/verite-site.md).
**Règle durable (L39) : chaque étude de cas d'une app porte en tête sa date de mise à jour et la liste des dépôts qu'elle décrit**, pour savoir quelle page suit quel dépôt : composant `EtudeFraicheur` (`depots`, et `date` « AAAA-MM-JJ » propre à l'étude — sans `date`, la date `DATE_MAJ` des études AetherWX et jobmail-assistant de `frontend/src/lib/etude-fraicheur.mjs`), ou, pour ol-companion, warhammer40k et finance-tracker, une ligne dont la date et les dépôts portent `data-testid="date-maj"` et `data-testid="depots-decrits"`. Toute app ajoutée à `frontend/src/data/apps.ts` doit en avoir un, sinon `frontend/tests/l39-etudes-datees.e2e.test.mjs` échoue ; à chaque relecture d'une étude, corriger sa date. Les études avatar-pandora, evatosorus et claude-code-codex ont été relues le 17-11-2026. Tout chiffre repris de l'état réel est écrit par `chiffreDate` — valeur, date du relevé et source dans la même phrase ; une valeur absente donne « … non relevé au <date> : <pourquoi> » (un entier ≥ 0 seul est un relevé, jamais de valeur devinée). Toute capture passe par le composant `Capture` : légende « Capture du <date> [(carte 2D, avant le globe)] — <description> », cadre au rapport du fichier réservé avant chargement (il grandit avec le message de chargement ou d'erreur au lieu de le rogner, à 320 px comme à police 200 %), message de chargement puis, si le fichier échoue, message d'erreur nommant la capture (sans renvoi vers un dépôt). Le test R3 balaie aussi la prose des quatre études : effectif de pods, scripts, taille de `globe.component.ts` ou « quatre mois de prod » sans date de relevé dans la phrase font échouer le build de tests. Tests : `frontend/tests/l38-etude-fraicheur.test.mjs` et `l38-etudes-aetherwx.e2e.test.mjs` (lit `dist`).

Les étoiles, licences et dates de push des outils testés (`frontend/src/data/tools-tested.ts` et `tools-tested-recents.ts`) viennent de l'API GitHub (et de npm pour les licences de paquets). Deux sources, jamais mélangées sur une carte :

- **relevé commun** : champs `stars` et `lastPush`, relevés pour tout le catalogue à la date affichée sur `/case-studies` (constante `TOOLS_SURVEYED_AT`) ; la corriger avec les valeurs, test : `frontend/tests/l56-verite-outils.e2e.test.mjs` ;
- **relevé du banc** (`releveBanc: { le, stars, lastPush?, depot? }`) : pour un outil passé au banc après le relevé commun, les étoiles et le dernier push relevés le jour du banc `le`, tels que la description les cite (« 41,8 k étoiles », « dernier push le jour même ») ; la carte les affiche avec « (relevé le …) ». `lastPush` est omis seulement si le banc ne l'a pas relevé. `depot` nomme le dépôt parent quand l'outil n'a pas de dépôt à lui (un plugin de `claude-plugins-official`) : la carte dit que le relevé est le sien.

Le champ `verdict` est le badge de la carte : le verdict écrit dans la fiche, ou, quand la fiche a une étude de cas (`caseStudyHref`), celui de la Décision de l'étude ; sans verdict écrit, la carte dit « sans verdict ». Étoiles affichées au format du texte de la page (« 41,8 k » en français). Tests : `frontend/tests/l126-verdicts.test.mjs` (verdict ↔ Décision, relevés ↔ description) et `l126-carte-outil.e2e.test.mjs` (cartes construites).

## Tests

`cd frontend && ../scripts/avec-node.sh npx astro build`, puis `../scripts/avec-node.sh npm test` dans le même dossier.
Les tests navigateur demandent le Chromium de la version installée de `playwright-core` ; s'il manque, ils échouent en
donnant la commande, à lancer depuis la racine :
`cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium`.

## Revue du contenu

Cinq pages de contenu disent quand elles ont été revues : `/ecosystem`, `/theory`,
`/learning`, `/videos` et les outils testés de `/case-studies` (pas encore
`/start` ni les guides). Le bloc (`frontend/src/components/site/RevueContenu.astro`)
affiche la dernière revue, le rythme (tous les 30 jours) et la prochaine ; un
dépliant dit ce que la revue a mis à jour, ce qui est signalé périmé (avec sa
source et sa date de relevé) et ce qui n'a pas été revérifié. Si la date de la
prochaine revue passe sans nouvelle revue, la page affiche « Revue en retard » :
rendu au build, puis recalculé au jour du visiteur sans nouveau build
(`frontend/src/lib/retard-revue.mjs`, sur toutes les pages). Aucun test ne mesure une page à la date réelle (L145) : le
navigateur des tests vit au jour fixé par `frontend/tests/lib/horloge.mjs`
(« à jour » par défaut, option `horloge` de `newContext` pour un autre jour,
`CCC_ETAT_REVUE='en retard'` pour rejouer des tests avec toutes les pages en
retard), et `frontend/tests/lib/date-du-build.mjs` construit le site à une autre
date (commande en tête du fichier).

- **Source unique** : `PAGES_REVUES` dans `frontend/src/lib/revue-contenu.mjs`,
  une clé par page (`derniereRevue`, `corrige`, `perimes`, `nonVerifie`). Les
  pages ne passent que `page="…"` au composant ; aucune date n'est recopiée
  ailleurs. Les actualités de `/ecosystem` vivent dans
  `frontend/src/data/veille-ecosysteme.mjs` (`date`, `nature` `publie` ou
  `releve`, `source`, `page` = clé de `PAGES_REVUES`), la plus récente en tête.
- **Faire une revue** : partir des résumés hebdomadaires de la veille, vérifier
  chaque fait de la page sur sa source en ligne (notes de version, documentation
  Anthropic, API GitHub pour étoiles, licences et dates, contrôle des liens),
  corriger la page, puis mettre à jour sa fiche dans `PAGES_REVUES` (date du
  jour, ce qui a changé, ce qui est périmé, ce qui n'a pas été revérifié) et
  ajouter les actualités sourcées ; un commit par page.
- **Gardes du build** : une date invalide, une date dans le futur (comparée au
  jour de Paris, pas au jour UTC), un élément périmé ou une actualité sans
  source, ou des actualités dans le désordre font échouer le build. Tests :
  `frontend/tests/l21-revue-contenu.test.mjs` et
  `frontend/tests/l21-revue-contenu.e2e.test.mjs`.

## Leçons du lundi

La page `/ce-qu-on-apprend` se met à jour depuis un fichier JSON Lines, `lecons-publiques.jsonl`, gardé hors du
dépôt sur la machine du lead. Une leçon par ligne, cinq champs obligatoires : `date` (AAAA-MM-JJ), `regle`, `quand`,
`mecanisme`, `chiffre` ; plus `relu`, posé par la commande de relecture, jamais à la main.

**Une leçon n'est publiée qu'une fois relue.** `relu` est l'empreinte SHA-256 de ses cinq champs : absente, la leçon
attend ; le texte change après la relecture, l'empreinte ne correspond plus et la leçon attend de nouveau. Depuis la
racine :

```bash
# 1. lire en entier les leçons qui attendent, chacune avec son empreinte
scripts/avec-node.sh node frontend/scripts/lecons-relire.mjs <chemin de lecons-publiques.jsonl>
# 2. marquer relue celle qu'on vient de lire — une seule par appel, jamais toutes à la fois
scripts/avec-node.sh node frontend/scripts/lecons-relire.mjs <chemin de lecons-publiques.jsonl> --poser <empreinte>
# 3. chaque lundi : produire le JSON de la page
scripts/avec-node.sh node frontend/scripts/lecons.mjs <chemin de lecons-publiques.jsonl> --noms <liste privée de noms>
```

La troisième commande garde les leçons relues des 30 derniers jours, la plus récente en tête, écrit
`frontend/src/data/lecons.json` (à commiter) et nomme les leçons qui attendent, avec la commande pour les lire. Tant
qu'aucune leçon n'est relue, le JSON est vide et la page affiche sa phrase d'attente. Elle ne juge plus le sens d'un
mot ; elle refuse seulement (`frontend/src/lib/lecons-formes.mjs`) :

- des **formes fermées** : adresse électronique ; adresse IP (zéros de tête compris quand ils tiennent sur trois
  chiffres : `192.168.001.020`, pas `01.02.03.04` ; après « version », seule une adresse d'un réseau privé est
  refusée) ; chemin absolu — tout `/mot` que ne précède ni lettre, ni chiffre, ni
  `_ . ~ - /` (`/home/…`, `/archives clients/…`, `/@home/…`, `/c/Users/…`, mais aussi `50 €/mois`, `</li>`, `**/x`, `(a+b)/2`,
  `${TMPDIR}/x`, `?next=/accueil` dans une adresse permise : écrire « 50 € par mois »), sauf si son premier mot est dans `CHEMINS_PERMIS` (liste courte de commandes et de routes publiques :
  `/clear`, `/compact`, `/hud`, `/api`, `/en`, `/app`, `/nouveautes` ; le refus nomme le morceau et dit d'y ajouter
  son premier mot, sans ponctuation, s'il est public) ; `et/ou`, `km/h`, `src/lib/x.mjs`, `../x`, `2/3` passent ; tout `/` collé à une
  option, quelle qu'elle soit (`-I/home/…`, `-czf/srv/…`, `--exclude/srv/…`, tiret typographique compris), `~/…`, dossier
  personnel écrit par une variable (`$HOME/…`, `"$HOME"/…`, `$env:HOME/…`, `%USERPROFILE%\…`), lecteur Windows,
  `\Users\…`, partage réseau `\\serveur` ou
  `//serveur/partage` ; adresse web (schéma ou `www.`) dont l'hôte est hors de `HOTES_PERMIS`, qui n'est pas en
  http(s), qui porte un identifiant, ou qui cache une autre forme fermée dans ses paramètres ; hôte nu suivi d'un
  chemin ou d'un port (`intranet.exemple.fr/wiki`). Un nom d'hôte seul, sans schéma, chemin ni port, n'est pas une
  forme fermée : s'il est privé, il va dans la liste de noms. Une forme coupée par un caractère invisible ou écrite
  en caractères de pleine largeur (`／home／…`) est lue comme un lecteur la voit, et `https:/hôte` ou `https:hôte.tld`
  comme `https://hôte` (`http:80` n'est pas une adresse) ;
- tout mot de la **liste privée de noms** : un fichier texte en UTF-8 gardé hors du dépôt, donné par `--noms` — un nom
  par ligne, ligne `#…` ou fin de ligne ` # …` en commentaire. Le nom est cherché en mot entier, sans tenir compte
  des majuscules, des accents, des caractères invisibles ni de la forme de l'apostrophe ; espace et trait d'union se
  valent, et un nom de plusieurs mots est aussi trouvé collé ou joint par un seul `_` ou `.` (`jean.martin`,
  `JeanMartin`), jamais à travers une fin de phrase (`Jean. Martin a relu`).

Sans cette liste, la commande le dit et n'écrit rien ; la liste n'est jamais copiée dans le dépôt, et un refus ne cite
que le mot trouvé dans la leçon. Une seule ligne refusée (forme fermée, nom de la liste, champ manquant ou inconnu,
date fausse ou future, leçon écrite deux fois) : code 1, la raison avec le numéro de ligne, rien n'est écrit. Le build
revérifie, sans la liste (la CI ne l'a pas), `relu`, les formes fermées, la fenêtre de 30 jours et l'absence de
doublon : ce qui protège un nom absent de la liste, c'est la relecture.

`--poser` relit la source juste avant d'écrire et tient un verrou `<source>.verrou` le temps de l'écriture : deux
appels en même temps ne perdent aucune relecture ; un verrou resté d'un appel interrompu se supprime à la main (le
message le dit). `--jour AAAA-MM-JJ` rejoue un autre jour de relevé, dans les deux commandes. Le lancement du lundi se
règle dans le moteur, pas dans ce dépôt.

## Mise à jour hebdo

Un workflow GitHub Actions (`.github/workflows/batch-update.yml`) tourne chaque
lundi à 06:00 UTC :

1. Scrape les sources définies (`scripts/sources/*.ts`) :
   - `simon-willison` (Atom feed)
   - `humancoders` (RSS, filtré sur `claude code|claude|anthropic|mcp`)
   - `anthropic-news` (RSS avec fallback gracieux)
   - `github-anthropics-skills` (GitHub API)
   - `github-mcp-servers` (GitHub API)
2. Pour chaque entrée nouvelle : appel Anthropic SDK pour résumer/structurer
   en FR (140 chars max, filtre `[off-topic]` automatique)
3. Merge avec les seeds JSON existants dans `frontend/src/data/feeds/`
   (dédup par hash URL, cap 50 par source)
4. Commit auto sur `main` → Cloudflare Pages rebuild

Le composant `LatestNews.astro` lit ces feeds JSON au build time pour
afficher les 10 articles les plus récents sur `/learning`.

Le composant `NouveautesATester.astro` (`/ecosystem`) lit au build
`github-anthropics-skills.json` et `github-mcp-servers.json` : il montre les
éléments absents du catalogue (`frontend/src/data/ecosystem.ts`, même lien ou
même nom). Le batch note aussi, pour chaque source relevée sans erreur, l'instant
de son passage dans `frontend/src/data/feeds/derniers-releves.json` : c'est la
date « Dernier relevé le … » du bloc. Le `fetchedAt` d'une entrée n'est posé
qu'à sa première apparition ; il ne date que la dernière nouveauté, et le bloc
n'affiche que « Dernière nouveauté relevée le … » tant qu'aucun passage n'est
noté. Le build échoue si un lien de ces flux sort du dépôt de la source, si un
fichier de flux manque ou si une date est illisible.

Secrets requis dans le repo GitHub : `ANTHROPIC_API_KEY`, `YOUTUBE_API_KEY`
(optionnel, pour `/videos`).

Le workflow a deux jobs : `refresh` lance le batch (clés, jeton en lecture
seule) et passe en artefact tout ce qu'il a changé dans le dépôt ; `commit`
n'applique ce diff que s'il ne touche que `frontend/src/data/feeds/*.json` en
fichiers texte ordinaires (`.github/scripts/controle-patch.sh`, sinon le job
échoue en listant chaque motif ; test `frontend/tests/l77-controle-patch.test.mjs`),
puis pousse (écriture, sans clé ni installation npm). Les outils du
batch (`tsx`, `@anthropic-ai/sdk`) ont une version exacte dans `package.json`
et `package-lock.json` à la racine ; les actions sont épinglées par sha, tag en
commentaire. En local :

```bash
npm ci                                   # à la racine
npx tsx scripts/batch-update.ts --dry-run --no-summarize
```

## Crédits IA

- **Code** — pair-programming avec [Claude Code](https://claude.com/claude-code)
  (Anthropic). 0 ligne de code écrite par l'humain.
- **Background visuel** — image cyberpunk générée via
  [openart.ai](https://openart.ai) (clin d'œil Blade Runner).
- **Résumés batch hebdo** — `claude-haiku-4-5` via Anthropic SDK.

## Repos cousins

Cinq autres apps perso construites avec Claude Code :

- [warhammer40k](https://github.com/Sylad/warhammer40k) — Codex W40K (Angular + NestJS)
- [finance-tracker](https://github.com/Sylad/finance-tracker) — Tracker finances perso (React + NestJS)
- [ol-companion](https://github.com/Sylad/ol-companion) — Compagnon OL (React + NestJS + SSE)
- [avatar-pandora](https://github.com/Sylad/avatar-pandora) — Codex Avatar (Astro + R3F)
- [evatosorus](https://github.com/Sylad/evatosorus) — Codex paléonto (Astro + React)

## License

MIT — voir [LICENSE](LICENSE).
