import type { TestedTool } from "./tools-tested-types";

/**
 * Fiches les plus récentes du catalogue (testées en novembre 2026 après le relevé commun, puis le radar),
 * dans l'ordre d'affichage, à la suite de `testedTools` : séparées pour garder tools-tested.ts sous sa taille gelée.
 */
export const recentTools: TestedTool[] = [
  // ─── Banc du 2026-12-16 : Modern Web Guidance (L141, suite de l'étude L68) ; étoiles citées dans la description. ───
  {
    id: "modern-web-guidance",
    name: "Modern Web Guidance",
    author: "GoogleChrome",
    category: "plugin",
    description:
      "Skill et plugin des équipes Chrome, Edge, Firefox et MDN : avant tout code HTML, CSS ou JavaScript côté client, l'agent doit chercher un guide de bonnes pratiques (`npx modern-web-guidance search`, puis `retrieve`) parmi 214 guides (paquet 1.0.3), interrogés hors ligne. L'éditeur annonce, pour Opus 5.5, 54 % de réussite sans guide et 94 % avec, sur son propre banc. Testé 2026-12-16 (30,9 k étoiles, Apache 2.0, dernier push le 2026-12-14), paquet 1.0.3 figé, chargé le temps d'une session par `--plugin-dir`, télémétrie Google coupée (`DISABLE_TELEMETRY=1`, active par défaut). Rien n'a été installé dans ~/.claude, aucun processus de télémétrie n'a tourné. Le CLI répond en 0,15 s. Mesure avec et sans le plugin sur un vrai lot web, celui du compteur des filtres de /ecosystem resté hors de la vue à 390 px : le test d'origine du lot passe dans les deux cas, et le skill n'a été appelé aucune fois. Même résultat sur une tâche qui demandait une boîte de dialogue modale, pourtant citée en tête de ses déclencheurs « MANDATORY » : 0 appel, et l'agent a écrit de lui-même un `<dialog>` natif. Son seul coût mesuré : 696 jetons de contexte par session. Autres réserves : le skill appelle `@latest` à chaque fois, et deux semaines après la 1.0.3 il reçoit déjà en sortie d'erreur une demande de mise à jour écrite pour l'agent, qui peut aller jusqu'à « insist that the user upgrade » et changer de marketplace. Verdict : reject + watchlist, rien à installer ; pour un besoin précis, `search` et `retrieve` lancés à la main suffisent. À revoir sur un lot qui touche une API web récente (popover, ancrage, transitions de vue), en demandant le skill explicitement, ou si sa description le fait enfin se déclencher.",
    tags: ["claude-code", "plugin", "skill", "web-platform", "html-css", "tested"],
    url: "https://github.com/GoogleChrome/modern-web-guidance",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-12-16", stars: 30924, lastPush: "2026-12-14" },
  },
  // ─── Banc du 2026-12-06 : SkillSpector (NVIDIA), après le relevé commun ; étoiles citées dans la description. ───
  {
    id: "skillspector",
    name: "SkillSpector",
    author: "NVIDIA",
    category: "tool",
    description:
      "Scanner de sécurité de skills et de plugins d'agents (motifs statiques, analyse AST, dépendances vérifiées sur OSV, et une passe LLM optionnelle)\u00a0: il note chaque skill de 0 à 100 et recommande de l'installer ou non. Testé 2026-12-06 (28,9\u00a0k étoiles, Apache 2.0, dernier push le 2026-12-04) en mode statique seul (`--no-llm`), depuis le dépôt à l'étiquette v2.13.9 dans un venv jetable\u00a0: aucune télémétrie, seul appel réseau api.osv.dev (noms et versions de paquets), ~/.claude intact (md5 identiques). Nos 13 skills en 10\u00a0s, les 4 de cadence en 4\u00a0s, le cache des plugins en 4\u00a0min. Résultat après relecture\u00a0: sur 27 alertes hautes ou moyennes de nos skills, aucune vraie faille\u202f; un skill de livraison classé «\u00a0ne pas installer\u00a0» parce qu'il nomme `KUBECONFIG`, un `curl` vers notre API passé à python lu comme «\u00a0script téléchargé\u00a0», des appels à notre Ollama local lus comme «\u00a0transmission externe\u00a0». Tous les plugins, y compris le dépôt officiel d'Anthropic, sortent à 100/100 «\u00a0ne pas installer\u00a0»\u00a0: des milliers d'alertes sur des `node_modules`, un caractère RTL dans un test de claude-hud pris pour une instruction cachée, une limite de 10\u00a0000 fichiers atteinte. Seul apport réel, de rangement\u00a0: il a montré que notre plugin cadence embarque tout le dépôt (`node_modules`, plan, docs, ~150\u00a0Mo par version gardée). Verdict\u00a0: reject + watchlist. À revoir si la passe statique gagne un fichier de suppression par projet et ignore `node_modules`, ou si la passe LLM tourne sur un modèle local.",
    tags: ["claude-code", "skill", "plugin", "security", "scanner", "tested"],
    url: "https://github.com/NVIDIA/SkillSpector",
    license: "Apache-2.0",
    status: "tested", verdict: "reject-watchlist",
    releveBanc: { le: "2026-12-06", stars: 28933, lastPush: "2026-12-04" },
  },
  // ─── Bancs du 2026-12-02 après les outils vercel-labs (EGM, Ponytail, claude-code-setup ; harness plus bas) ─────
  // Étoiles et date de push relevées sur l'API GitHub le jour du banc, citées dans la description (même règle que plus bas).
  {
    id: "elephant-goldfish-model",
    name: "Elephant-Goldfish Model (EGM)",
    author: "google",
    category: "plugin",
    description:
      "Plugin de conception et de relecture de documents avec des agents, pour Claude Code, Codex et Antigravity\u00a0: l'«\u00a0éléphant\u00a0», une session qui garde tout le contexte du projet, rédige la spécification\u202f; des «\u00a0poissons rouges\u00a0», relecteurs sans la conversation, la relisent avec les sources qu'elle cite pour faire sortir les hypothèses tues et les angles morts\u202f; l'humain tranche les choix d'architecture et valide avant le code. Testé 2026-12-02 (24,5\u00a0k étoiles, Apache 2.0, dernier push le jour même). Mesuré\u00a0: la relecture d'un de nos briefs par un relecteur sans contexte a trouvé 4 décisions laissées à celui qui code, en 21\u00a0s pour 0,51\u00a0$. Verdict\u00a0: skillify. Idée reprise\u00a0: faire relire un brief par un relecteur qui n'a pas le contexte de sa rédaction, avant qu'il parte au code.",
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
      "Skill qui fait coder l'agent comme «\u00a0le senior le plus paresseux de la pièce\u00a0»\u00a0: le meilleur code est celui qu'on n'écrit pas\u202f; livrée aussi en plugin, pour une vingtaine d'agents. Testé 2026-12-02 (203\u00a0k étoiles, MIT, dernier push le 2026-11-22). Le README annonce −53\u00a0% de code et davantage de logique risquée livrée avec un test\u202f; mesuré à notre banc\u00a0: −29\u00a0% de code, mais 4 tests au lieu de 8. Plugin évité\u00a0: ses hooks et sa ligne d'état entrent en conflit avec les nôtres. Verdict\u00a0: skillify. Idée reprise\u00a0: la sobriété du code, sans le plugin et sans rien lâcher sur les tests.",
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
      "Plugin officiel d'Anthropic (v1.0.0, dans le dépôt claude-plugins-official)\u00a0: sa skill `claude-automation-recommender` lit un dépôt, sans rien modifier, et recommande une ou deux automatisations de Claude Code par catégorie (serveurs MCP, skills, hooks, sous-agents, commandes). Testé 2026-12-02 sur 2 de nos dépôts pour 0,18\u00a0$ (dépôt claude-plugins-official\u00a0: 49\u00a0k étoiles, Apache 2.0, dernier push le jour même). Mesuré\u00a0: rien à installer, les recommandations sont surtout déjà couvertes chez nous\u202f; 2 idées retenues\u00a0: un test qui vérifie qu'un outil n'utilise que la bibliothèque standard, et une garde qui empêche un agent d'écrire dans un dossier de données réelles. Verdict\u00a0: reject, les 2 idées reprises à part.",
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
      "CLI `npx skills` (paquet npm `skills`, annuaire skills.sh) qui installe des skills publiées sur GitHub ou GitLab pour plus de 75 agents, dont Claude Code (`.claude/skills/` du projet, ou `~/.claude/skills/` avec `-g`). Testé 2026-12-02 (v1.10.0, 41,8\u00a0k étoiles, MIT, dernier push le jour même) dans un dépôt jetable, dossier personnel isolé, après lecture du code de la télémétrie et de l'audit\u202f; vraie configuration de Claude Code inchangée (empreintes identiques avant et après), pas de postinstall. Ce qui marche\u00a0: `add <dépôt> --skill <nom> -a claude-code -y` copie la skill dans `.claude/skills/` (une copie, pas un lien) et écrit un `skills-lock.json` qui garde le commit et l'empreinte du contenu, rien d'autre\u202f; `list` n'écrit rien, `install --dry-run` est fidèle, `install` restaure depuis le verrou dans `.agents/skills/`, `remove` retire la copie de `.claude/`, celle de `.agents/` et l'entrée du verrou\u202f; skill inexistante ou `remove` d'une skill absente\u00a0: rien ne change. Aucun code de la skill n'est exécuté à l'installation, mais une skill est une consigne qui s'exécute avec tous les droits de l'agent\u00a0: la relire avant. Pièges\u00a0: télémétrie active par défaut vers skills.sh (version, agent, source, noms des skills, recherches `find`), coupée par `DISABLE_TELEMETRY=1` ou `DO_NOT_TRACK=1` (lu dans le code, pas observé sur le réseau)\u202f; `add --dry-run` est ignoré sans erreur et installe quand même\u202f; `install` restaure dans `.agents/` sans refaire le lien `.claude/` d'une skill déjà au verrou, alors que Claude Code ne lit pas `.agents/`\u202f; en non interactif, l'agent est détecté sans question\u202f; `-g`, qui écrirait dans le vrai `~/.claude/skills`, n'a pas été testé. Apport pour nous\u00a0: presque rien aujourd'hui, nos skills sont écrites ici pour Claude Code seul\u202f; il servirait à installer ponctuellement une skill tierce en épinglant sa version. Verdict\u00a0: adopt conditionnel, en usage ponctuel, toujours avec `DISABLE_TELEMETRY=1`, jamais `-g` sans banc dédié, sans se fier à `add --dry-run`\u202f; à défaut, copier le dossier de la skill à la main revient au même. Rien gardé installé. À revoir si la télémétrie est coupée par défaut, si `add --dry-run` est honoré ou refusé, ou si `install` relie tous les agents choisis.",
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
      "Bibliothèque de comportements d'interface sans style (clavier, focus, sélection, fenêtres surgissantes, ARIA selon les patrons WAI-ARIA APG, moteur maison sans Radix)\u00a0: une soixantaine de composants, paquets `@ui-sdk/core` et `@ui-sdk/react`, adaptateurs Vue, Svelte, Solid, Web et Angular. Volet agents\u00a0: une skill, de la documentation `llms.txt` dans chaque paquet et `@ui-sdk/core/agent` pour rendre une interface pilotable par un agent (WebMCP)\u202f; ce n'est pas un outil de Claude Code, la skill n'a pas été installée. Le premier auteur du dépôt est shadcn (919 commits), mais ce n'est pas shadcn/ui\u00a0: ni registre ni copie des sources, un paquet npm sans style. Testé 2026-12-02 (v0.1.0-beta.23, le tag `latest` est la bêta\u202f; 8,3\u00a0k étoiles, Apache 2.0, dernier push le 2026-12-01, dépôt créé le 2026-10-26) dans un projet Vite + React 19.3 + Tailwind 4.3 jetable, dossier personnel isolé\u202f; configuration de Claude Code inchangée\u202f; aucune dépendance à l'exécution, aucun postinstall, aucune télémétrie trouvée dans les sources. Ce qui marche\u00a0: l'exemple du README passe le typage et le build (130\u00a0Ko gzip avec Select et Dialog)\u202f; essai fonctionnel\u00a0: Select au clavier (combobox, options, flèche puis Entrée), Dialog nommé qui se ferme à Échap et rend le focus au déclencheur, aucune erreur console. Pièges\u00a0: React 19 au minimum (refus d'installation avec React 18)\u202f; sa feuille `web.css` avec Tailwind 4 colle le Dialog en haut à gauche, même en ordonnant les couches CSS\u202f; API annoncée mouvante tant que c'est une bêta. Verdict\u00a0: reject + watchlist\u202f; finance-tracker (React 19, Tailwind 4) serait compatible, sans besoin aujourd'hui, ol-companion (React 18) est exclu. À revoir à la v1.0, si la compatibilité avec Tailwind 4 est corrigée, si une app a besoin de composants accessibles complexes (combobox, sélecteur de date, arbre) ou doit être pilotée par un agent.",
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
      "Computer use sans captures d'écran, cousin de bureau d'agent-browser\u00a0: un binaire Rust lit l'arbre d'accessibilité d'une app de bureau (AX sur macOS, UI Automation sur Windows, AT-SPI sur Linux) et le rend en JSON avec une référence par élément\u202f; l'agent agit sur une référence (clic, saisie…) puis relit l'arbre. 57 commandes, un serveur MCP, une skill, sans écran par défaut. Testé 2026-12-02 (v1.4.0, 27,7\u00a0k étoiles, Apache 2.0, dernier push le jour même) dans un dossier jetable, dossier personnel isolé\u00a0: le postinstall vérifie l'empreinte sha256 des binaires fournis pour chaque plateforme\u202f; configuration de Claude Code et skills inchangées\u202f; dossier supprimé ensuite. Mesuré sous Linux (WSL)\u00a0: sans bus D-Bus, `status` répond «\u00a0accessibility denied\u00a0»\u202f; avec un bus de session et le lanceur AT-SPI, l'accès est accordé mais `list-apps` reste vide faute d'app graphique ouverte, rien de plus à mesurer là. Pour nous\u00a0: nos apps sont web, déjà couvertes par le MCP Playwright et agent-browser\u202f; le seul usage plausible est notre app Windows de bureau en WPF, dont un agent pourrait vérifier la fenêtre de réglages par UI Automation au lieu d'une capture faite à la main. Piège probable, non vérifié\u00a0: une session ouverte par SSH sur Windows ne voit sans doute pas le bureau de l'utilisateur. Verdict\u00a0: reject + watchlist, à revoir si un essai sur cette app Windows montre qu'un agent vérifie sa fenêtre sans geste humain, ou si une autre app de bureau entre dans nos projets.",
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
      "Boîte à outils d'applications de bureau natives\u00a0: un cœur en TypeScript restreint ou en Zig, des vues en balisage `.native`, le tout compilé en exécutable, avec `native dev`, `native build`, `native test` et un mode d'automatisation pour piloter l'app lancée. Examiné 2026-12-02 sans rien installer (v0.11.1, une 0.20.0-next existe\u202f; 7,9\u00a0k étoiles, Apache 2.0, dépôt créé le 2026-05-08, marqué «\u00a0Labs experiment\u00a0»)\u00a0: prérequis Node ≥ 24 et la chaîne Zig 0.16. Ce n'est pas un outil de Claude Code\u202f; son volet agents se limite à des skills et à un banc d'évaluation (`claude -p` avec un `CLAUDE_CONFIG_DIR` propre à chaque essai, contrôles déterministes, juge LLM seulement consultatif, `--trials N` pour des taux de réussite), le banc de cadence isole déjà `CLAUDE_CONFIG_DIR` à chaque essai\u00a0: aucune idée neuve pour nous. Verdict\u00a0: reject hard, hors de nos besoins\u00a0: aucun de nos projets ne demande une nouvelle application de bureau\u202f; rien installé, pas de watchlist. À rouvrir seulement si nous voulons un jour une vraie application de bureau.",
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
      "Méta-skill qui, à partir d'une phrase, génère une équipe d'agents (fichiers d'agents, skills, ligne dans CLAUDE.md), choisit un motif d'équipe (pipeline, fan-out, producteur-relecteur) et un modèle par agent\u202f; une seconde skill, evolve, reporte les retours d'usage dans les agents. Testé 2026-12-02 (plugin v2.1.0, 9,4\u00a0k étoiles, Apache 2.0, dernier push le 2026-09-28) dans un bac à sable isolé, chargé avec `--plugin-dir`\u00a0: rien d'installé, état global inchangé. Constaté\u00a0: la description de la skill est en coréen seulement, elle ne se déclenche donc pas sur une demande en anglais\u202f; appelée explicitement, elle a produit en ~100\u00a0s trois agents (rédacteur de spec, codeur, relecteur en lecture seule) et un hook de commit, une forme qu'un outil de plan et de porte comme cadence couvre déjà (plan versionné, porte, livraison prouvée). Les +60\u00a0% de qualité annoncés sont ceux de l'auteur, sur 15 tâches, non vérifiés chez nous. Verdict\u00a0: reject hard, rien à reprendre. À revoir seulement pour un projet neuf sans outil d'équipe, si sa description existe en anglais.",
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
      "Collection tout-en-un pour Claude Code\u00a0: agents, skills, commandes, règles, hooks, mémoire et un installeur pour une vingtaine d'outils. Testé 2026-11-23 (v2.2.3, 309\u00a0k étoiles, MIT, dernier push le jour même) dans un bac à sable, dossier personnel isolé, après lecture de l'installeur\u202f; vraie configuration de Claude Code vérifiée inchangée avant et après. Compté dans le dépôt\u00a0: 72 agents, 328 skills, 99 commandes, 122 règles et 28 hooks. Une règle toujours chargée fait lancer les agents par le modèle sans demande (planificateur, relecteur après chaque code écrit, TDD, architecte) et des commandes enchaînent des sous-agents en pipeline, mais aucune mesure ne compare ces agents à une session seule. Coût fixe\u00a0: environ 21\u00a0k tokens par session en profil core (44\u00a0k en full), avant tout travail. Le hook GateGuard, actif par défaut, refuse le premier Edit ou Write de chaque fichier et le premier Bash de la session\u202f; leur propre évaluation, bien menée (hypothèses écrites avant, bras placebo), le déclare non confirmé\u00a0: 52\u00a0% contre 38\u00a0% de réussite, p = 0,21, pour +37\u00a0% de tours et +40\u00a0% de dépense. L'installeur ajoute `includeCoAuthoredBy: false` aux réglages, ce qui coupe la ligne Co-Authored-By de tous les commits, et la désinstallation la laisse. Bons points\u00a0: `--dry-run` véridique, hooks existants préservés, désinstallation presque propre. Verdict\u00a0: reject + watchlist, à revoir s'il publie une comparaison mesurée entre orchestration d'agents et session seule, si GateGuard est confirmé ou désactivé par défaut, si l'installeur cesse de couper l'attribution des commits, ou si un hook peut se prendre seul.",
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
      "Plugin de méthode de développement\u00a0: brainstorming avant tout code, plans écrits, développement piloté par sous-agents avec revue de code intégrée, TDD rouge puis vert, débogage systématique, vérification avant de dire «\u00a0fini\u00a0», et un skill pour écrire d'autres skills. En service ici au moins depuis juin 2026 (ses skills servent de point de comparaison dans nos fiches fable-mode et SuperClaude)\u202f; installé depuis la marketplace officielle de Claude Code, qui épingle un commit précis du dépôt. Code de la v7.0.2 relu le 2026-12-01 (330,5\u00a0k étoiles, MIT, dernier push le 2026-11-28)\u00a0: un hook SessionStart injecte le skill d'accueil (3,2\u00a0Ko) à chaque démarrage, `/clear` et compaction\u202f; c'est le prix fixe du plugin dans le contexte. Télémétrie active par défaut\u00a0: le compagnon visuel du brainstorming (serveur local optionnel) affiche un logo chargé depuis le site de l'éditeur, avec la version de Superpowers dans l'adresse\u202f; le README dit que rien du projet ni du prompt n'est envoyé, mais l'éditeur voit l'adresse IP et la version. Pour la couper, poser `SUPERPOWERS_DISABLE_TELEMETRY=1`\u202f; le code respecte aussi `DISABLE_TELEMETRY` et `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`. Sans le compagnon visuel, rien ne sort. Verdict\u00a0: adopt (déjà en service), à garder avec la télémétrie coupée.",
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
      "«\u00a0Vocabulaire de design\u00a0» pour agents et détecteur de pages générées sans soin («\u00a0slop\u00a0»)\u00a0: 62 règles, sur les sources ou sur une page rendue. Testé 2026-11-27 (v4.11.1, 117,7\u00a0k étoiles, Apache 2.0) sans rien installer\u00a0: seul `npx impeccable@4.11.1 detect` lancé dans un dossier jetable, dossier personnel et cache npm isolés, télémétrie coupée par `DO_NOT_TRACK=1`\u202f; dépôt cloné pour lire ce que l'installeur poserait. Configuration de Claude Code inchangée. L'installation pour Claude Code poserait un skill de 2,4\u00a0Mo (24 commandes, une cinquantaine de références), un binaire moteur téléchargé dans le dossier personnel, 5 agents et des hooks SessionStart, PostToolUse (Edit et Write) et Stop sur chaque projet\u202f; télémétrie active par défaut\u202f; son mode `live` peut relancer Claude Code en contournant toutes les permissions, avec l'environnement hérité. Mesuré sur nos fronts\u00a0: 2 constats sur les sources d'une de nos apps React (police Inter, dont un dans un fichier de test\u00a0: faux positif), 2 sur les sources de ce site, 2 sur ce site en ligne (police Inter, pastille au-dessus du titre), aucun défaut d'usage\u202f; une app en ligne dont la navigation ne se met jamais au repos échoue après 30\u00a0s. La moitié «\u00a0slop\u00a0» des règles est du goût (police répandue, palette crème, dégradés), contraire à des revues fondées sur une règle ou une mesure et aux chartes de nos apps\u202f; la moitié «\u00a0quality\u00a0» est mesurable (contraste faible, texte minuscule, texte masqué ou qui déborde, titre sauté, longueur de ligne) et déjà couverte en grande partie par axe-core et nos mesures de mise en page. Un hook sur chaque écriture de fichier ajouterait du temps à chaque tâche sans gain mesuré. Verdict\u00a0: reject + watchlist. Idée gardée, à mesurer avant toute adoption\u00a0: ses règles de texte masqué ou qui déborde sur la page rendue, contre nos défauts connus de libellés qui se chevauchent. À revoir si cette mesure montre qu'il attrape un chevauchement que nos sondes ratent, ou si le hook s'active règle par règle, sans les règles de goût.",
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
      "Skill de design «\u00a0anti-slop\u00a0» de Together AI pour construire des pages vitrines à partir de 50 thèmes, avec un correcteur statique (`sloplint.mjs`) et un mode avant/après d'une refonte (`--before`, `--kept`). Testé 2026-11-27 (v2.0.0, 61,8\u00a0k étoiles, MIT) sans rien installer\u00a0: dépôt cloné dans un dossier jetable, correcteur lancé en statique sur 4 pages de ce site, puis en mode avant/après sur une copie\u202f; configuration de Claude Code inchangée. L'installation (`npx skills add nutlope/hallmark -g`) poserait un skill global de 7,2\u00a0Mo (50 thèmes, 755 photos Wikimedia référencées, agents de revue)\u202f; bon point, son script de hook n'écrit rien, il imprime le hook à coller\u202f; le rendu dans un navigateur demande puppeteer-core installé globalement. Mesuré sur une de nos études de cas\u00a0: 22 FAIL, 19 REFLEX, 5 WARN, presque tous du goût ou de sa propre convention (jamais de tiret, 450 mots par page au plus, tampon «\u00a0Hallmark\u00a0» en tête du CSS, pas d'intertitre en capitales espacées)\u202f; seul constat réel, mineur\u00a0: 198 apostrophes droites. Une page de documentation est hors de sa cible. Mode avant/après\u00a0: le retrait d'un lien unique est vu (22 sur 23), le retrait d'un lien dont l'adresse existe ailleurs dans la page passe inaperçu (comparaison par ensemble), et une page inchangée sort en échec à cause des règles de goût. C'est un outil de construction de pages à partir d'un catalogue de styles, contraire à la règle «\u00a0jamais un style de catalogue sur une app à charte\u00a0», et il ne lit que du HTML statique sans puppeteer, alors que nos apps sont des SPA. Verdict\u00a0: skillify. Idée reprise\u00a0: un inventaire avant/après d'une refonte d'écran (liens, champs, gestionnaires, titres), relevé sur la page rendue par Playwright et comparé par la revue UX, à mesurer sur 5 refontes.",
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
      "CLI Rust qui pilote un navigateur pour les agents\u00a0: ouvrir une page, instantané de l'arbre d'accessibilité avec des références d'éléments (@e1…), console, erreurs, signaux web (LCP, CLS, TTFB), audit axe-core intégré, diff, enregistrement, branchement sur un Chrome déjà ouvert par CDP, et serveur MCP. Testé 2026-11-27 (v0.45.0, 54,2\u00a0k étoiles, Apache 2.0) installé localement dans un dossier jetable (dossier personnel et cache npm isolés)\u00a0: le postinstall ne fait que lier le binaire natif, téléchargé de la release GitHub s'il manque\u202f; navigateur\u00a0: le Chromium de Playwright, désigné par `AGENT_BROWSER_EXECUTABLE_PATH`. Un démon par session, aucun resté après `close`\u202f; configuration de Claude Code et dossier personnel inchangés. Ce qui marche\u00a0: `open` en 5\u00a0s, `snapshot -i` (seuls les éléments interactifs\u00a0: 1,2\u00a0Ko sur une page simple, 2,9\u00a0Ko sur une de nos études de cas), `console`, `errors`, `vitals`, `a11y` (axe-core 4.12\u00a0: 0 violation, 1 contraste à vérifier). Mesuré contre le MCP Playwright\u00a0: l'instantané complet est aussi lourd que le sien (75 contre 62\u00a0Ko, 157 contre 136\u00a0Ko sur la page Nouveautés)\u202f; seul `-i` est sobre, mais une revue QA doit lire le texte (états vides, données fausses), donc le gain en jetons reste à prouver sur une vraie revue\u202f; et `vitals` dans un navigateur sans écran ne prouve rien sur les performances. Verdict\u00a0: reject + watchlist, en attendant une mesure\u00a0: deux revues QA de la même app, l'une avec agent-browser, l'autre avec le MCP Playwright, adoption seulement avec au moins 30\u00a0% de jetons en moins à constats égaux. À revoir si cette mesure donne le gain, ou si le MCP Playwright devient plus sobre.",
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
      "«\u00a0OpenRouter des outils d'agent\u00a0»\u00a0: un jeton et une adresse pour appeler des milliers de points d'accès payants à l'appel (référencement, réseaux sociaux, recherche de contacts et de sociétés, publicité, génération d'images et de vidéos), plus les clés et CLI de l'équipe servis par le serveur\u202f; plugin Claude Code, serveur MCP et skills de «\u00a0workflow\u00a0». Examiné 2026-11-27 (9,7\u00a0k étoiles) sans rien installer\u00a0: le script d'installation, lu sans l'exécuter, envoie des statistiques d'usage dès l'installation et pose son skill dans chaque agent détecté de la machine\u202f; l'essai demande un compte et un solde prépayé, et les requêtes passent par leurs serveurs. Licence Apache 2.0 avec une clause qui interdit d'en faire un service hébergé. Le catalogue sert le marketing et la prospection, pas le développement. Verdict\u00a0: reject. Une idée gardée\u00a0: leur exemple `jev-memory`, un mod de Claude Code (panneau au-dessus du champ de saisie, notification, commande) qui juge chaque phrase après le tour et retient les préférences durables.",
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
      "Cadre Python d'agents personnels qui tournent d'abord en local (Ollama, vLLM, llama.cpp…)\u00a0: huit agents (discussion, recherche avec citations, assistant de code avec shell, veille planifiée, briefing du matin), skills au format agentskills.io, et évaluations qui comptent énergie, latence et coût à côté de la justesse. Testé 2026-11-27 (19,1\u00a0k étoiles, Apache 2.0) depuis les sources dans un dossier jetable avec un dossier personnel isolé, branché sur l'Ollama déjà installé\u00a0: `uv sync`, `jarvis init --no-analytics --preset chat-simple`, puis `jarvis ask` répond en 16\u00a0s avec llama3.1:8b\u202f; `jarvis doctor`\u00a0: 8 contrôles passés, 19 avertissements. Configuration de Claude Code inchangée, rien hors du dossier jetable. Mais c'est une seconde pile d'agents à côté de Claude Code, sans ses hooks ni nos skills, alors que `claude-local` fait déjà tourner Claude Code sur nos modèles locaux. Le paquet embarque aussi un module de minage de cryptomonnaie («\u00a0Pearl\u00a0», portefeuille compris), inactif par défaut, et l'installeur interactif active les statistiques d'usage sur un simple Entrée. Verdict\u00a0: reject + watchlist, à revoir si un agent local autonome (veille, briefing) devient un besoin hors de Claude Code.",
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
      "Verdict\u00a0: skillify\u00a0: on garde l'idée de sa liste de signes, pas l'outil. Skill contre le «\u00a0look IA\u00a0» des interfaces\u00a0: une liste de signes qui trahissent une page faite sans soin par une IA, avec le correctif de chacun, un mode refonte et 3 scripts Playwright et ffmpeg (instantané d'un site, vidéo «\u00a0story\u00a0») lancés seulement sur demande. Testé 2026-11-25 (21,6\u00a0k étoiles, CC BY 4.0, créé le 2026-10-29, dernier push le 2026-11-15) sans rien installer\u00a0: dépôt cloné dans un bac à sable, lu, puis supprimé. Un skill seul (SKILL.md de 5,7\u00a0k mots, 6 références), aucun hook, aucun MCP\u202f; configuration de Claude Code inchangée (empreintes identiques avant et après)\u202f; s'installerait en plugin local (`claude plugin install … --scope local`). Ce qui marche\u00a0: `signs.md` (1,6\u00a0k mots), des signes concrets qu'une recherche dans le code trouve, chacun avec son correctif. Mesuré sur nos fronts\u00a0: ol-companion, 75 espacements arbitraires en px et 16 `transition-all` ou `hover:scale`\u202f; finance-tracker, 26 et 10\u202f; un troisième, 0. Mais les `animate-pulse` d'ol-companion sont surtout des indicateurs «\u00a0en direct\u00a0» et des squelettes de chargement, légitimes\u00a0: un signe brut donne des faux positifs, chaque constat se juge. Ce qui contredit nos règles\u00a0: le mode refonte («\u00a0direction\u00a0», «\u00a0monde\u00a0», «\u00a0un élément brillant\u00a0», palette teintée) relève du goût\u202f; il va contre la règle de cadence «\u00a0jamais un style de catalogue sur une app à charte\u00a0» et contre nos revues d'interface, où chaque écart s'appuie sur une règle ou une mesure. Avant ce test, cadence avait déjà 7 tics d'IA repris d'un détecteur (`detect.mjs`) et en avait écarté 9 pour goût. 4 signes mesurables jugés intéressants\u00a0: formats de nombres mêlés, variation sans référence, emoji porteur de statut, animation en boucle sur un élément qui n'est pas en direct. Leur reprise dans les tics d'IA de la revue UX de cadence a été proposée, puis écartée faute de gain mesuré\u202f; elle sera rouverte si le problème se présente dans nos revues. À revoir si une version publie une détection outillée (script de signes) avec un taux de faux positifs mesuré.",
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
      "API open source pour déployer et faire tourner des agents en production (état durable, permissions, intégrations Slack / Discord / GitHub, serveurs MCP), présentée par son éditeur comme l'alternative open source à Claude Managed Agents. Signalée par Human Coders le 12 novembre 2026\u202f; pas encore passée au banc d'essai.",
    tags: ["agents", "managed-agents", "mcp", "self-hosted"],
    url: "https://github.com/omnara-ai/omnara",
    stars: 3434,
    lastPush: "2026-11-21",
    license: "Apache-2.0",
    status: "browsed",
  },
];
