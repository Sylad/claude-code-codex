import type { TestedTool } from "./tools-tested-types";

/**
 * Fiches les plus récentes du catalogue (testées en novembre 2026 après le relevé commun, puis le radar),
 * dans l'ordre d'affichage, à la suite de `testedTools` : séparées pour garder tools-tested.ts sous sa taille gelée.
 */
export const recentTools: TestedTool[] = [
  // ─── Bancs du 2026-12-02 après les outils vercel-labs (EGM, Ponytail, claude-code-setup ; harness plus bas) ─────
  // Étoiles et date de push relevées sur l'API GitHub le jour du banc, citées dans la description (même règle que plus bas).
  {
    id: "elephant-goldfish-model",
    name: "Elephant-Goldfish Model (EGM)",
    author: "google",
    category: "plugin",
    description:
      "Plugin de conception et de relecture de documents avec des agents, pour Claude Code, Codex et Antigravity : l'« éléphant », une session qui garde tout le contexte du projet, rédige la spécification ; des « poissons rouges », relecteurs sans la conversation, la relisent avec les sources qu'elle cite pour faire sortir les hypothèses tues et les angles morts ; l'humain tranche les choix d'architecture et valide avant le code. Testé 2026-12-02 (24,5 k étoiles, Apache 2.0, dernier push le jour même). Mesuré : la relecture d'un de nos briefs par un relecteur sans contexte a trouvé 4 décisions laissées à celui qui code, en 21 s pour 0,51 $. Verdict : skillify. Idée reprise : faire relire un brief par un relecteur qui n'a pas le contexte de sa rédaction, avant qu'il parte au code.",
    tags: ["claude-code", "plugin", "review", "specification", "fresh-context", "skillify", "tested"],
    url: "https://github.com/google/elephant-goldfish-model",
    license: "Apache-2.0",
    status: "tested", verdict: "skillify",
    releveBanc: { le: "2026-12-02", stars: 24500, lastPush: "2026-12-02" },
  },
  {
    id: "ponytail",
    name: "Ponytail",
    author: "DietrichGebert",
    category: "skill",
    description:
      "Skill qui fait coder l'agent comme « le senior le plus paresseux de la pièce » : le meilleur code est celui qu'on n'écrit pas ; livrée aussi en plugin, pour une vingtaine d'agents. Testé 2026-12-02 (203 k étoiles, MIT, dernier push le 2026-11-22). Le README annonce −53 % de code et davantage de logique risquée livrée avec un test ; mesuré à notre banc : −29 % de code, mais 4 tests au lieu de 8. Plugin évité : ses hooks et sa ligne d'état entrent en conflit avec les nôtres. Verdict : skillify. Idée reprise : la sobriété du code, sans le plugin et sans rien lâcher sur les tests.",
    tags: ["claude-code", "skill", "yagni", "code-size", "skillify", "tested"],
    url: "https://github.com/DietrichGebert/ponytail",
    license: "MIT",
    status: "tested", verdict: "skillify",
    releveBanc: { le: "2026-12-02", stars: 203000, lastPush: "2026-11-22" },
  },
  {
    id: "claude-code-setup",
    name: "claude-code-setup",
    author: "anthropics",
    category: "plugin",
    description:
      "Plugin officiel d'Anthropic (v1.0.0, dans le dépôt claude-plugins-official) : sa skill `claude-automation-recommender` lit un dépôt, sans rien modifier, et recommande une ou deux automatisations de Claude Code par catégorie (serveurs MCP, skills, hooks, sous-agents, commandes). Testé 2026-12-02 sur 2 de nos dépôts pour 0,18 $ (dépôt claude-plugins-official : 49 k étoiles, Apache 2.0, dernier push le jour même). Mesuré : rien à installer, les recommandations sont surtout déjà couvertes chez nous ; 2 idées retenues : un test qui vérifie qu'un outil n'utilise que la bibliothèque standard, et une garde qui empêche un agent d'écrire dans un dossier de données réelles. Verdict : reject, les 2 idées reprises à part.",
    tags: ["claude-code", "plugin", "official", "automation", "hooks", "tested"],
    url: "https://github.com/anthropics/claude-plugins-official/tree/main/plugins/claude-code-setup",
    license: "Apache-2.0",
    status: "tested", verdict: "reject",
    // Le plugin n'a pas de dépôt à lui : relevé du dépôt qui le contient, nommé sur la carte.
    releveBanc: { le: "2026-12-02", stars: 49000, lastPush: "2026-12-02", depot: "claude-plugins-official" },
  },
  // ─── 4 outils vercel-labs passés au banc 2026-12-02 (bac à sable, dossier personnel isolé) ─────
  // Étoiles et date de push relevées le jour du banc, citées dans la description (même règle que plus bas).
  {
    id: "vercel-skills",
    name: "skills (npx skills)",
    author: "vercel-labs",
    category: "tool",
    description:
      "CLI `npx skills` (paquet npm `skills`, annuaire skills.sh) qui installe des skills publiées sur GitHub ou GitLab pour plus de 75 agents, dont Claude Code (`.claude/skills/` du projet, ou `~/.claude/skills/` avec `-g`). Testé 2026-12-02 (v1.10.0, 41,8 k étoiles, MIT, dernier push le jour même) dans un dépôt jetable, dossier personnel isolé, après lecture du code de la télémétrie et de l'audit ; vraie configuration de Claude Code inchangée (empreintes identiques avant et après), pas de postinstall. Ce qui marche : `add <dépôt> --skill <nom> -a claude-code -y` copie la skill dans `.claude/skills/` (une copie, pas un lien) et écrit un `skills-lock.json` qui garde le commit et l'empreinte du contenu, rien d'autre ; `list` n'écrit rien, `install --dry-run` est fidèle, `install` restaure depuis le verrou dans `.agents/skills/`, `remove` retire la copie de `.claude/`, celle de `.agents/` et l'entrée du verrou ; skill inexistante ou `remove` d'une skill absente : rien ne change. Aucun code de la skill n'est exécuté à l'installation, mais une skill est une consigne qui s'exécute avec tous les droits de l'agent : la relire avant. Pièges : télémétrie active par défaut vers skills.sh (version, agent, source, noms des skills, recherches `find`), coupée par `DISABLE_TELEMETRY=1` ou `DO_NOT_TRACK=1` (lu dans le code, pas observé sur le réseau) ; `add --dry-run` est ignoré sans erreur et installe quand même ; `install` restaure dans `.agents/` sans refaire le lien `.claude/` d'une skill déjà au verrou, alors que Claude Code ne lit pas `.agents/` ; en non interactif, l'agent est détecté sans question ; `-g`, qui écrirait dans le vrai `~/.claude/skills`, n'a pas été testé. Apport pour nous : presque rien aujourd'hui, nos skills sont écrites ici pour Claude Code seul ; il servirait à installer ponctuellement une skill tierce en épinglant sa version. Verdict : adopt conditionnel, en usage ponctuel, toujours avec `DISABLE_TELEMETRY=1`, jamais `-g` sans banc dédié, sans se fier à `add --dry-run` ; à défaut, copier le dossier de la skill à la main revient au même. Rien gardé installé. À revoir si la télémétrie est coupée par défaut, si `add --dry-run` est honoré ou refusé, ou si `install` relie tous les agents choisis.",
    tags: ["claude-code", "cli", "skills", "registry", "multi-agents", "telemetry", "tested"],
    url: "https://github.com/vercel-labs/skills",
    license: "MIT",
    status: "tested", verdict: "adopt-conditionnel",
    releveBanc: { le: "2026-12-02", stars: 41800, lastPush: "2026-12-02" },
  },
  {
    id: "vercel-ui",
    name: "UI SDK",
    author: "vercel-labs",
    category: "framework",
    description:
      "Bibliothèque de comportements d'interface sans style (clavier, focus, sélection, fenêtres surgissantes, ARIA selon les patrons WAI-ARIA APG, moteur maison sans Radix) : une soixantaine de composants, paquets `@ui-sdk/core` et `@ui-sdk/react`, adaptateurs Vue, Svelte, Solid, Web et Angular. Volet agents : une skill, de la documentation `llms.txt` dans chaque paquet et `@ui-sdk/core/agent` pour rendre une interface pilotable par un agent (WebMCP) ; ce n'est pas un outil de Claude Code, la skill n'a pas été installée. Le premier auteur du dépôt est shadcn (919 commits), mais ce n'est pas shadcn/ui : ni registre ni copie des sources, un paquet npm sans style. Testé 2026-12-02 (v0.1.0-beta.23, le tag `latest` est la bêta ; 8,3 k étoiles, Apache 2.0, dernier push le 2026-12-01, dépôt créé le 2026-10-26) dans un projet Vite + React 19.3 + Tailwind 4.3 jetable, dossier personnel isolé ; configuration de Claude Code inchangée ; aucune dépendance à l'exécution, aucun postinstall, aucune télémétrie trouvée dans les sources. Ce qui marche : l'exemple du README passe le typage et le build (130 Ko gzip avec Select et Dialog) ; essai fonctionnel : Select au clavier (combobox, options, flèche puis Entrée), Dialog nommé qui se ferme à Échap et rend le focus au déclencheur, aucune erreur console. Pièges : React 19 au minimum (refus d'installation avec React 18) ; sa feuille `web.css` avec Tailwind 4 colle le Dialog en haut à gauche, même en ordonnant les couches CSS ; API annoncée mouvante tant que c'est une bêta. Verdict : reject + watchlist ; finance-tracker (React 19, Tailwind 4) serait compatible, sans besoin aujourd'hui, ol-companion (React 18) est exclu. À revoir à la 1.0, si la compatibilité avec Tailwind 4 est corrigée, si une app a besoin de composants accessibles complexes (combobox, sélecteur de date, arbre) ou doit être pilotée par un agent.",
    tags: ["ui-components", "headless", "accessibility", "react", "wai-aria", "tested"],
    url: "https://github.com/vercel-labs/ui",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-12-02", stars: 8286, lastPush: "2026-12-01" },
  },
  {
    id: "vercel-agent-desktop",
    name: "agent-desktop",
    author: "vercel-labs",
    category: "tool",
    description:
      "Computer use sans captures d'écran, cousin de bureau d'agent-browser : un binaire Rust lit l'arbre d'accessibilité d'une app de bureau (AX sur macOS, UI Automation sur Windows, AT-SPI sur Linux) et le rend en JSON avec une référence par élément ; l'agent agit sur une référence (clic, saisie…) puis relit l'arbre. 57 commandes, un serveur MCP, une skill, sans écran par défaut. Testé 2026-12-02 (v1.4.0, 27,7 k étoiles, Apache 2.0, dernier push le jour même) dans un dossier jetable, dossier personnel isolé : le postinstall vérifie l'empreinte sha256 des binaires fournis pour chaque plateforme ; configuration de Claude Code et skills inchangées ; dossier supprimé ensuite. Mesuré sous Linux (WSL) : sans bus D-Bus, `status` répond « accessibility denied » ; avec un bus de session et le lanceur AT-SPI, l'accès est accordé mais `list-apps` reste vide faute d'app graphique ouverte, rien de plus à mesurer là. Pour nous : nos apps sont web, déjà couvertes par le MCP Playwright et agent-browser ; le seul usage plausible est notre app Windows de bureau en WPF, dont un agent pourrait vérifier la fenêtre de réglages par UI Automation au lieu d'une capture faite à la main. Piège probable, non vérifié : une session ouverte par SSH sur Windows ne voit sans doute pas le bureau de l'utilisateur. Verdict : reject + watchlist, à revoir si un essai sur cette app Windows montre qu'un agent vérifie sa fenêtre sans geste humain, ou si une autre app de bureau entre dans nos projets.",
    tags: ["computer-use", "accessibility", "desktop", "rust", "cli", "mcp", "tested"],
    url: "https://github.com/vercel-labs/agent-desktop",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-12-02", stars: 27700, lastPush: "2026-12-02" },
  },
  {
    id: "vercel-native",
    name: "Native SDK",
    author: "vercel-labs",
    category: "framework",
    description:
      "Boîte à outils d'applications de bureau natives : un cœur en TypeScript restreint ou en Zig, des vues en balisage `.native`, le tout compilé en exécutable, avec `native dev`, `native build`, `native test` et un mode d'automatisation pour piloter l'app lancée. Examiné 2026-12-02 sans rien installer (v0.11.1, une 0.20.0-next existe ; 7,9 k étoiles, Apache 2.0, dépôt créé le 2026-05-08, marqué « Labs experiment ») : prérequis Node ≥ 24 et la chaîne Zig 0.16. Ce n'est pas un outil de Claude Code ; son volet agents se limite à des skills et à un banc d'évaluation (`claude -p` avec un `CLAUDE_CONFIG_DIR` propre à chaque essai, contrôles déterministes, juge LLM seulement consultatif, `--trials N` pour des taux de réussite), le banc de cadence isole déjà `CLAUDE_CONFIG_DIR` à chaque essai : aucune idée neuve pour nous. Verdict : reject hard, hors de nos besoins : aucun de nos projets ne demande une nouvelle application de bureau ; rien installé, pas de watchlist. À rouvrir seulement si nous voulons un jour une vraie application de bureau.",
    tags: ["desktop", "native-apps", "typescript", "zig", "evals"],
    url: "https://github.com/vercel-labs/native",
    license: "Apache-2.0",
    status: "browsed", verdict: "reject-hard",
    releveBanc: { le: "2026-12-02", stars: 7900 },
  },
  // harness (revfactory) : banc du 02-12, rangé après les outils vercel-labs pour ne pas décaler leurs cartes.
  {
    id: "revfactory-harness",
    name: "harness",
    author: "revfactory",
    category: "plugin",
    description:
      "Méta-skill qui, à partir d'une phrase, génère une équipe d'agents (fichiers d'agents, skills, ligne dans CLAUDE.md), choisit un motif d'équipe (pipeline, fan-out, producteur-relecteur) et un modèle par agent ; une seconde skill, evolve, reporte les retours d'usage dans les agents. Testé 2026-12-02 (plugin v2.1.0, 9,4 k étoiles, Apache 2.0, dernier push le 2026-09-28) dans un bac à sable isolé, chargé avec `--plugin-dir` : rien d'installé, état global inchangé. Constaté : la description de la skill est en coréen seulement, elle ne se déclenche donc pas sur une demande en anglais ; appelée explicitement, elle a produit en ~100 s trois agents (rédacteur de spec, codeur, relecteur en lecture seule) et un hook de commit, une forme qu'un outil de plan et de porte comme cadence couvre déjà (plan versionné, porte, livraison prouvée). Les +60 % de qualité annoncés sont ceux de l'auteur, sur 15 tâches, non vérifiés chez nous. Verdict : reject hard, rien à reprendre. À revoir seulement pour un projet neuf sans outil d'équipe, si sa description existe en anglais.",
    tags: ["claude-code", "plugin", "meta-skill", "agent-team", "orchestration", "tested"],
    url: "https://github.com/revfactory/harness",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-hard",
    releveBanc: { le: "2026-12-02", stars: 9400, lastPush: "2026-09-28" },
  },
  // ─── Testé 2026-11-23 au banc d'essai (bac à sable, profils core et full) ─────
  // Étoiles et date de push relevées le jour du test, citées dans la description (même règle que plus bas).
  {
    id: "ecc",
    name: "ECC (everything-claude-code)",
    author: "affaan-m",
    category: "framework",
    description:
      "Collection tout-en-un pour Claude Code : agents, skills, commandes, règles, hooks, mémoire et un installeur pour une vingtaine d'outils. Testé 2026-11-23 (v2.2.3, 309 k étoiles, MIT, dernier push le jour même) dans un bac à sable, dossier personnel isolé, après lecture de l'installeur ; vraie configuration de Claude Code vérifiée inchangée avant et après. Compté dans le dépôt : 72 agents, 328 skills, 99 commandes, 122 règles et 28 hooks. Une règle toujours chargée fait lancer les agents par le modèle sans demande (planificateur, relecteur après chaque code écrit, TDD, architecte) et des commandes enchaînent des sous-agents en pipeline, mais aucune mesure ne compare ces agents à une session seule. Coût fixe : environ 21 k tokens par session en profil core (44 k en full), avant tout travail. Le hook GateGuard, actif par défaut, refuse le premier Edit ou Write de chaque fichier et le premier Bash de la session ; leur propre évaluation, bien menée (hypothèses écrites avant, bras placebo), le déclare non confirmé : 52 % contre 38 % de réussite, p = 0,21, pour +37 % de tours et +40 % de dépense. L'installeur ajoute `includeCoAuthoredBy: false` aux réglages, ce qui coupe la ligne Co-Authored-By de tous les commits, et la désinstallation la laisse. Bons points : `--dry-run` véridique, hooks existants préservés, désinstallation presque propre. Verdict : reject + watchlist, à revoir s'il publie une comparaison mesurée entre orchestration d'agents et session seule, si GateGuard est confirmé ou désactivé par défaut, si l'installeur cesse de couper l'attribution des commits, ou si un hook peut se prendre seul.",
    tags: ["claude-code", "agents", "skills", "hooks", "orchestration", "tested"],
    url: "https://github.com/affaan-m/ECC",
    license: "MIT",
    status: "tested",
    caseStudyHref: "/case-studies/ecc", verdict: "reject-watchlist",
    releveBanc: { le: "2026-11-23", stars: 309000, lastPush: "2026-11-23" },
  },
  // ─── Outil en service sans fiche, relu 2026-12-01 (étude Make Time des « meilleurs skills ») ─────
  // Étoiles et date de push relevées le jour de la relecture, citées dans la description (même règle que plus bas).
  {
    id: "superpowers",
    name: "Superpowers",
    author: "obra (Jesse Vincent, Prime Radiant)",
    category: "plugin",
    description:
      "Plugin de méthode de développement : brainstorming avant tout code, plans écrits, développement piloté par sous-agents avec revue de code intégrée, TDD rouge puis vert, débogage systématique, vérification avant de dire « fini », et un skill pour écrire d'autres skills. En service ici au moins depuis juin 2026 (ses skills servent de point de comparaison dans nos fiches fable-mode et SuperClaude) ; installé depuis la marketplace officielle de Claude Code, qui épingle un commit précis du dépôt. Code de la v7.0.2 relu le 2026-12-01 (330,5 k étoiles, MIT, dernier push le 2026-11-28) : un hook SessionStart injecte le skill d'accueil (3,2 Ko) à chaque démarrage, `/clear` et compaction ; c'est le prix fixe du plugin dans le contexte. Télémétrie active par défaut : le compagnon visuel du brainstorming (serveur local optionnel) affiche un logo chargé depuis le site de l'éditeur, avec la version de Superpowers dans l'adresse ; le README dit que rien du projet ni du prompt n'est envoyé, mais l'éditeur voit l'adresse IP et la version. Pour la couper, poser `SUPERPOWERS_DISABLE_TELEMETRY=1` ; le code respecte aussi `DISABLE_TELEMETRY` et `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`. Sans le compagnon visuel, rien ne sort. Verdict : adopt (déjà en service), à garder avec la télémétrie coupée.",
    tags: ["claude-code", "plugin", "skills", "methodology", "tdd", "telemetry", "tested"],
    url: "https://github.com/obra/superpowers",
    license: "MIT",
    status: "tested", verdict: "adopt",
    releveBanc: { le: "2026-12-01", stars: 330500, lastPush: "2026-11-28" },
  },
  // ─── 3 outils testés 2026-11-27 (design anti-slop + navigateur pour agents) ─────
  // Étoiles et date de push relevées le jour du test : citées dans la description et reprises dans
  // `releveBanc` (affiché sur la carte avec son jour), jamais dans `stars` / `lastPush`, réservés au
  // relevé commun (TOOLS_SURVEYED_AT). Date de push non relevée au banc : ni dans la fiche ni sur la carte.
  {
    id: "impeccable",
    name: "impeccable",
    author: "pbakaus",
    category: "skill",
    description:
      "« Vocabulaire de design » pour agents et détecteur de pages générées sans soin (« slop ») : 62 règles, sur les sources ou sur une page rendue. Testé 2026-11-27 (v4.11.1, 117,7 k étoiles, Apache 2.0) sans rien installer : seul `npx impeccable@4.11.1 detect` lancé dans un dossier jetable, dossier personnel et cache npm isolés, télémétrie coupée par `DO_NOT_TRACK=1` ; dépôt cloné pour lire ce que l'installeur poserait. Configuration de Claude Code inchangée. L'installation pour Claude Code poserait un skill de 2,4 Mo (24 commandes, une cinquantaine de références), un binaire moteur téléchargé dans le dossier personnel, 5 agents et des hooks SessionStart, PostToolUse (Edit et Write) et Stop sur chaque projet ; télémétrie active par défaut ; son mode `live` peut relancer Claude Code en contournant toutes les permissions, avec l'environnement hérité. Mesuré sur nos fronts : 2 constats sur les sources d'une de nos apps React (police Inter, dont un dans un fichier de test : faux positif), 2 sur les sources de ce site, 2 sur ce site en ligne (police Inter, pastille au-dessus du titre), aucun défaut d'usage ; une app en ligne dont la navigation ne se met jamais au repos échoue après 30 s. La moitié « slop » des règles est du goût (police répandue, palette crème, dégradés), contraire à des revues fondées sur une règle ou une mesure et aux chartes de nos apps ; la moitié « quality » est mesurable (contraste faible, texte minuscule, texte masqué ou qui déborde, titre sauté, longueur de ligne) et déjà couverte en grande partie par axe-core et nos mesures de mise en page. Un hook sur chaque écriture de fichier ajouterait du temps à chaque tâche sans gain mesuré. Verdict : reject + watchlist. Idée gardée, à mesurer avant toute adoption : ses règles de texte masqué ou qui déborde sur la page rendue, contre nos défauts connus de libellés qui se chevauchent. À revoir si cette mesure montre qu'il attrape un chevauchement que nos sondes ratent, ou si le hook s'active règle par règle, sans les règles de goût.",
    tags: ["claude-code", "skill", "design", "anti-slop", "lint", "hooks", "tested"],
    url: "https://github.com/pbakaus/impeccable",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-11-27", stars: 117700 },
  },
  {
    id: "hallmark",
    name: "hallmark",
    author: "Nutlope",
    category: "skill",
    description:
      "Skill de design « anti-slop » de Together AI pour construire des pages vitrines à partir de 50 thèmes, avec un correcteur statique (`sloplint.mjs`) et un mode avant/après d'une refonte (`--before`, `--kept`). Testé 2026-11-27 (v2.0.0, 61,8 k étoiles, MIT) sans rien installer : dépôt cloné dans un dossier jetable, correcteur lancé en statique sur 4 pages de ce site, puis en mode avant/après sur une copie ; configuration de Claude Code inchangée. L'installation (`npx skills add nutlope/hallmark -g`) poserait un skill global de 7,2 Mo (50 thèmes, 755 photos Wikimedia référencées, agents de revue) ; bon point, son script de hook n'écrit rien, il imprime le hook à coller ; le rendu dans un navigateur demande puppeteer-core installé globalement. Mesuré sur une de nos études de cas : 22 FAIL, 19 REFLEX, 5 WARN, presque tous du goût ou de sa propre convention (jamais de tiret, 450 mots par page au plus, tampon « Hallmark » en tête du CSS, pas d'intertitre en capitales espacées) ; seul constat réel, mineur : 198 apostrophes droites. Une page de documentation est hors de sa cible. Mode avant/après : le retrait d'un lien unique est vu (22 sur 23), le retrait d'un lien dont l'adresse existe ailleurs dans la page passe inaperçu (comparaison par ensemble), et une page inchangée sort en échec à cause des règles de goût. C'est un outil de construction de pages à partir d'un catalogue de styles, contraire à la règle « jamais un style de catalogue sur une app à charte », et il ne lit que du HTML statique sans puppeteer, alors que nos apps sont des SPA. Verdict : skillify. Idée reprise : un inventaire avant/après d'une refonte d'écran (liens, champs, gestionnaires, titres), relevé sur la page rendue par Playwright et comparé par la revue UX, à mesurer sur 5 refontes.",
    tags: ["claude-code", "skill", "design", "anti-slop", "themes", "refactoring", "skillify", "tested"],
    url: "https://github.com/Nutlope/hallmark",
    license: "MIT",
    status: "tested", verdict: "skillify",
    releveBanc: { le: "2026-11-27", stars: 61800 },
  },
  {
    id: "agent-browser",
    name: "agent-browser",
    author: "vercel-labs",
    category: "tool",
    description:
      "CLI Rust qui pilote un navigateur pour les agents : ouvrir une page, instantané de l'arbre d'accessibilité avec des références d'éléments (@e1…), console, erreurs, signaux web (LCP, CLS, TTFB), audit axe-core intégré, diff, enregistrement, branchement sur un Chrome déjà ouvert par CDP, et serveur MCP. Testé 2026-11-27 (v0.45.0, 54,2 k étoiles, Apache 2.0) installé localement dans un dossier jetable (dossier personnel et cache npm isolés) : le postinstall ne fait que lier le binaire natif, téléchargé de la release GitHub s'il manque ; navigateur : le Chromium de Playwright, désigné par `AGENT_BROWSER_EXECUTABLE_PATH`. Un démon par session, aucun resté après `close` ; configuration de Claude Code et dossier personnel inchangés. Ce qui marche : `open` en 5 s, `snapshot -i` (seuls les éléments interactifs : 1,2 Ko sur une page simple, 2,9 Ko sur une de nos études de cas), `console`, `errors`, `vitals`, `a11y` (axe-core 4.12 : 0 violation, 1 contraste à vérifier). Mesuré contre le MCP Playwright : l'instantané complet est aussi lourd que le sien (75 contre 62 Ko, 157 contre 136 Ko sur la page Nouveautés) ; seul `-i` est sobre, mais une revue QA doit lire le texte (états vides, données fausses), donc le gain en jetons reste à prouver sur une vraie revue ; et `vitals` dans un navigateur sans écran ne prouve rien sur les performances. Verdict : reject + watchlist, en attendant une mesure : deux revues QA de la même app, l'une avec agent-browser, l'autre avec le MCP Playwright, adoption seulement avec au moins 30 % de jetons en moins à constats égaux. À revoir si cette mesure donne le gain, ou si le MCP Playwright devient plus sobre.",
    tags: ["claude-code", "browser", "automation", "accessibility", "rust", "cli", "mcp", "tested"],
    url: "https://github.com/vercel-labs/agent-browser",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-11-27", stars: 54200 },
  },
  {
    id: "treg",
    name: "treg",
    author: "superdesigndev",
    category: "tool",
    description:
      "« OpenRouter des outils d'agent » : un jeton et une adresse pour appeler des milliers de points d'accès payants à l'appel (référencement, réseaux sociaux, recherche de contacts et de sociétés, publicité, génération d'images et de vidéos), plus les clés et CLI de l'équipe servis par le serveur ; plugin Claude Code, serveur MCP et skills de « workflow ». Examiné 2026-11-27 (9,7 k étoiles) sans rien installer : le script d'installation, lu sans l'exécuter, envoie des statistiques d'usage dès l'installation et pose son skill dans chaque agent détecté de la machine ; l'essai demande un compte et un solde prépayé, et les requêtes passent par leurs serveurs. Licence Apache 2.0 avec une clause qui interdit d'en faire un service hébergé. Le catalogue sert le marketing et la prospection, pas le développement. Verdict : reject. Une idée gardée : leur exemple `jev-memory`, un mod de Claude Code (panneau au-dessus du champ de saisie, notification, commande) qui juge chaque phrase après le tour et retient les préférences durables.",
    tags: ["claude-code", "mcp", "marketplace", "paid-api", "tested"],
    url: "https://github.com/superdesigndev/treg",
    license: "proprietary",
    status: "tested", verdict: "reject",
    releveBanc: { le: "2026-11-27", stars: 9700 },
  },
  {
    id: "openjarvis",
    name: "OpenJarvis",
    author: "open-jarvis (Stanford)",
    category: "framework",
    description:
      "Cadre Python d'agents personnels qui tournent d'abord en local (Ollama, vLLM, llama.cpp…) : huit agents (discussion, recherche avec citations, assistant de code avec shell, veille planifiée, briefing du matin), skills au format agentskills.io, et évaluations qui comptent énergie, latence et coût à côté de la justesse. Testé 2026-11-27 (19,1 k étoiles, Apache 2.0) depuis les sources dans un dossier jetable avec un dossier personnel isolé, branché sur l'Ollama déjà installé : `uv sync`, `jarvis init --no-analytics --preset chat-simple`, puis `jarvis ask` répond en 16 s avec llama3.1:8b ; `jarvis doctor` : 8 contrôles passés, 19 avertissements. Configuration de Claude Code inchangée, rien hors du dossier jetable. Mais c'est une seconde pile d'agents à côté de Claude Code, sans ses hooks ni nos skills, alors que `claude-local` fait déjà tourner Claude Code sur nos modèles locaux. Le paquet embarque aussi un module de minage de cryptomonnaie (« Pearl », portefeuille compris), inactif par défaut, et l'installeur interactif active les statistiques d'usage sur un simple Entrée. Verdict : reject + watchlist, à revoir si un agent local autonome (veille, briefing) devient un besoin hors de Claude Code.",
    tags: ["local-llm", "ollama", "agents", "framework", "python", "tested"],
    url: "https://github.com/open-jarvis/openjarvis",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-11-27", stars: 19100 },
  },
  // ─── Testé 2026-11-25 (skill anti-« look IA »), après le relevé commun du 22-11 ─────
  // Verdict en tête. Les 4 signes : reprise dans cadence proposée le 25-11 puis écartée le 29-11 (sans gain mesuré).
  // Étoiles et date de push relevées le jour du test, citées dans la description (même règle que plus haut).
  {
    id: "unslop",
    name: "unslop",
    author: "heydamir",
    category: "skill",
    description:
      "Verdict : skillify : on garde l'idée de sa liste de signes, pas l'outil. Skill contre le «\u00a0look IA\u00a0» des interfaces : une liste de signes qui trahissent une page faite sans soin par une IA, avec le correctif de chacun, un mode refonte et 3 scripts Playwright et ffmpeg (instantané d'un site, vidéo «\u00a0story\u00a0») lancés seulement sur demande. Testé 2026-11-25 (21,6\u00a0k étoiles, CC BY 4.0, créé le 2026-10-29, dernier push le 2026-11-15) sans rien installer : dépôt cloné dans un bac à sable, lu, puis supprimé. Un skill seul (SKILL.md de 5,7\u00a0k mots, 6 références), aucun hook, aucun MCP ; configuration de Claude Code inchangée (empreintes identiques avant et après) ; s'installerait en plugin local (`claude plugin install … --scope local`). Ce qui marche : `signs.md` (1,6\u00a0k mots), des signes concrets qu'une recherche dans le code trouve, chacun avec son correctif. Mesuré sur nos fronts : ol-companion, 75 espacements arbitraires en px et 16 `transition-all` ou `hover:scale` ; finance-tracker, 26 et 10 ; un troisième, 0. Mais les `animate-pulse` d'ol-companion sont surtout des indicateurs «\u00a0en direct\u00a0» et des squelettes de chargement, légitimes : un signe brut donne des faux positifs, chaque constat se juge. Ce qui contredit nos règles : le mode refonte («\u00a0direction\u00a0», «\u00a0monde\u00a0», «\u00a0un élément brillant\u00a0», palette teintée) relève du goût ; il va contre la règle de cadence «\u00a0jamais un style de catalogue sur une app à charte\u00a0» et contre nos revues d'interface, où chaque écart s'appuie sur une règle ou une mesure. Avant ce test, cadence avait déjà 7 tics d'IA repris d'un détecteur (`detect.mjs`) et en avait écarté 9 pour goût. 4 signes mesurables jugés intéressants : formats de nombres mêlés, variation sans référence, emoji porteur de statut, animation en boucle sur un élément qui n'est pas en direct. Leur reprise dans les tics d'IA de la revue UX de cadence a été proposée, puis écartée faute de gain mesuré ; elle sera rouverte si le problème se présente dans nos revues. À revoir si une version publie une détection outillée (script de signes) avec un taux de faux positifs mesuré.",
    tags: ["claude-code", "skill", "design", "anti-slop", "ux-review", "skillify", "tested"],
    url: "https://github.com/heydamir/unslop",
    license: "CC-BY-4.0",
    status: "tested", verdict: "skillify",
    releveBanc: { le: "2026-11-25", stars: 21600, lastPush: "2026-11-15" },
  },
  {
    id: "omnara",
    name: "Omnara",
    author: "omnara-ai",
    category: "framework",
    description:
      "API open source pour déployer et faire tourner des agents en production (état durable, permissions, intégrations Slack / Discord / GitHub, serveurs MCP), présentée par son éditeur comme l'alternative open source à Claude Managed Agents. Signalée par Human Coders le 12 novembre 2026 ; pas encore passée au banc d'essai.",
    tags: ["agents", "managed-agents", "mcp", "self-hosted"],
    url: "https://github.com/omnara-ai/omnara",
    stars: 3434,
    lastPush: "2026-11-21",
    license: "Apache-2.0",
    status: "browsed",
  },
];
