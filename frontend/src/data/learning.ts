import type { LearningEntry } from "./learning-types";

export const learningEntries: LearningEntry[] = [
  {
    id: "anthropic-news",
    name: "Anthropic Newsroom",
    kind: "blog",
    author: "Anthropic",
    description:
      "Source primaire pour les nouvelles versions de Claude, les lancements de Claude Code, les changements de règles d'usage et les annonces produit — directement chez Anthropic.",
    tags: ["claude", "anthropic", "versions", "officiel"],
    alias: ["releases", "news", "launches", "updates", "policy"],
    url: "https://www.anthropic.com/news",
  },
  {
    id: "anthropic-engineering",
    name: "Anthropic Engineering",
    kind: "engineering",
    author: "Équipe Anthropic Engineering",
    description:
      "Articles techniques fouillés sur le fonctionnement interne : codage agentique, exécution isolée (bac à sable), recherche à plusieurs agents, MCP, ingénierie du contexte, évaluations.",
    tags: ["claude-code", "agents", "mcp", "ingénierie", "officiel"],
    alias: ["engineering", "internals", "agentic coding", "sandboxing", "multi-agent research", "context engineering", "evals", "posts"],
    url: "https://www.anthropic.com/engineering",
  },
  {
    id: "claude-code-docs",
    name: "Claude Code Documentation",
    kind: "blog",
    author: "Anthropic",
    description:
      "La référence officielle : installation, ligne de commande, extensions pour IDE, hooks, skills, sous-agents, MCP, Agent SDK, routines, GitHub Actions. Mise à jour en continu.",
    tags: ["claude-code", "documentation", "agent-sdk", "mcp", "officiel"],
    alias: ["docs", "install", "cli", "ide", "subagents", "sub-agents", "tooling"],
    url: "https://code.claude.com/docs/en/overview",
  },
  {
    id: "simon-willison",
    name: "Simon Willison's Weblog",
    kind: "blog",
    author: "Simon Willison",
    description:
      "Notes pratiques presque quotidiennes sur Claude, Claude Code et les façons de travailler avec des agents. Le blog de liens de référence pour rester à jour sur l'outillage.",
    tags: ["claude", "agents", "modèles-de-langage", "outils"],
    alias: ["llm", "tools", "tooling", "patterns", "hands-on", "link-blog"],
    url: "https://simonwillison.net/",
    feed: "https://simonwillison.net/atom/everything/",
  },
  {
    id: "latent-space",
    name: "Latent Space",
    kind: "podcast",
    author: "swyx & Alessio Fanelli",
    description:
      "Podcast et newsletter aux formats longs sur la façon dont les laboratoires construisent agents, modèles et infrastructure. Suit régulièrement Anthropic et Claude Code.",
    tags: ["agents", "podcast", "infrastructure", "entretiens"],
    alias: ["infra", "interviews", "labs", "long-form"],
    url: "https://latent.space/",
    feed: "https://latent.space/feed",
  },
  {
    id: "every-chain-of-thought",
    name: "Every — Chain of Thought",
    kind: "newsletter",
    author: "Dan Shipper (Every)",
    description:
      "Essais d'un praticien qui construit avec Claude — Claude Code pour les chefs de produit, entreprises bâties sur des agents, critiques de modèles. Dernier essai relevé le 10 juillet 2026.",
    tags: ["claude", "agents", "pratique", "newsletter"],
    alias: ["practitioner", "pm", "ai-native", "weekly"],
    url: "https://every.to/chain-of-thought",
  },
  {
    id: "every-source-code",
    name: "Every — Source Code",
    kind: "newsletter",
    author: "Équipe Every",
    description:
      "Culture technique et méthodes de travail d'une entreprise née avec l'IA, qui livre avec des agents de code. Rythme irrégulier, jusqu'à trois articles par mois. À lire avec Anthropic Engineering.",
    tags: ["claude-code", "ingénierie", "pratique"],
    alias: ["engineering", "patterns", "practitioner", "ai-native"],
    url: "https://every.to/source-code",
  },
  {
    id: "hamel-husain",
    name: "Hamel's Blog",
    kind: "blog",
    author: "Hamel Husain",
    description:
      "La référence sur l'évaluation des grands modèles de langage, avec des travaux dédiés aux agents de code — directement applicable aux méthodes de travail avec Claude Code.",
    tags: ["évaluations", "agents", "agents-de-code"],
    alias: ["evals", "llm", "coding agents", "workflows"],
    url: "https://hamel.dev/",
    feed: "https://hamel.dev/index.xml",
  },
  {
    id: "eugene-yan",
    name: "Eugene Yan",
    kind: "blog",
    author: "Eugene Yan",
    description:
      "Modèles de conception pour les systèmes à base de grands modèles de langage, bases de la rédaction des consignes, modèle utilisé comme juge. Articles denses, riches en citations, directement applicables.",
    tags: ["modèles-de-langage", "conception", "évaluations"],
    alias: ["llm", "patterns", "evals", "prompting", "llm-as-judge", "fundamentals"],
    url: "https://eugeneyan.com/",
    feed: "https://eugeneyan.com/rss/",
  },
  {
    id: "chip-huyen",
    name: "Chip Huyen — Blog",
    kind: "blog",
    author: "Chip Huyen",
    description:
      "Conception de systèmes d'IA par l'autrice du livre « AI Engineering ». Articles sur les agents, les plateformes d'IA générative et les pièges des applications à base de grands modèles de langage en production. Dernier billet : janvier 2025.",
    tags: ["ingénierie-ia", "agents", "conception-de-systèmes"],
    alias: ["ai engineering", "system design", "genai", "llm", "apps"],
    url: "https://huyenchip.com/blog/",
    feed: "https://huyenchip.com/feed.xml",
  },
  {
    id: "ainews-smol",
    name: "AINews (Latent Space)",
    kind: "newsletter",
    author: "swyx / Latent Space",
    description:
      "Résumé de l'actualité IA, plusieurs fois par semaine, publié chez Latent Space (l'ancien site de Smol AI y renvoie) — le moyen le plus rapide de saisir les nouvelles versions de Claude, les sorties de Claude Code et les réactions de la communauté.",
    tags: ["newsletter", "résumé", "claude", "agents"],
    alias: ["digest", "smol ai", "news", "releases"],
    url: "https://latent.space/news/",
  },
  {
    id: "jay-alammar",
    name: "Jay Alammar — Illustrated Guides",
    kind: "blog",
    author: "Jay Alammar",
    description:
      "N'est plus mis à jour, mais reste incontournable : The Illustrated Transformer, GPT-2, BERT. La meilleure entrée en matière avant d'approfondir Claude. L'auteur publie désormais sur Substack.",
    tags: ["fondamentaux", "transformer", "illustré"],
    alias: ["fundamentals", "illustrated", "llm"],
    url: "https://jalammar.github.io/",
  },
  {
    id: "the-bearded-bear",
    name: "The Bearded Bear",
    kind: "blog",
    author: "Flavien Métivier",
    description:
      "Blog francophone d'un développeur qui écrit sur Claude Code en pratique : coût des sous-agents en quota, montage planificateur, générateur et évaluateur, enchaînements de commandes avec RTK.",
    tags: ["claude-code", "sous-agents", "quota", "fr"],
    alias: ["subagents", "workflows", "tooling"],
    url: "https://the-bearded-bear.com/blog",
    feed: "https://the-bearded-bear.com/blog/rss.xml",
  },
];
