export type ToolStatus = "tested" | "to-test" | "browsed";
export type ToolCategory =
  | "plugin"
  | "mcp"
  | "skill"
  | "tool"
  | "framework";

/**
 * L126 — verdict du banc d'essai (skill test-tool), tel que la fiche l'écrit : jamais déduit ni inventé.
 * Une fiche sans verdict écrit (repérée, à tester) n'en porte pas ; sa carte dit « Sans verdict ».
 */
export type ToolVerdict =
  | "adopt"
  | "adopt-conditionnel"
  | "skillify"
  | "reject-watchlist"
  | "reject"
  | "reject-hard"
  | "skip";

/** L126 — étoiles et dernier push relevés le jour du banc, quand ce jour suit le relevé commun (TOOLS_SURVEYED_AT). */
export interface ReleveBanc {
  /** Jour du relevé (AAAA-MM-JJ), affiché sur la carte. */
  le: string;
  stars: number;
  lastPush?: string;
  /**
   * Outil livré dans un dépôt qui en contient d'autres (plugin d'une place de marché) : nom de ce dépôt,
   * dont `stars`/`lastPush` sont le relevé. La carte le nomme, pour ne pas prêter ses étoiles à l'outil.
   */
  depot?: string;
}

export interface TestedTool {
  id: string;
  name: string;
  author: string;
  category: ToolCategory;
  description: string;
  tags: string[];
  url: string;
  stars?: number;
  lastPush?: string;
  /** Dépôt dont `stars`/`lastPush` sont le relevé, quand l'outil vit dans un dépôt qui en contient d'autres. */
  depot?: string;
  license?: string;
  status: ToolStatus;
  caseStudyHref?: string;
  verdict?: ToolVerdict;
  /**
   * Relevé du jour du banc, tant qu'il suit le relevé commun. Au relevé commun suivant (TOOLS_SURVEYED_AT avancé),
   * la fiche passe à `stars`/`lastPush` et perd ce champ.
   */
  releveBanc?: ReleveBanc;
}

/** L126 — étoiles et dernier push d'une carte : relevé du jour du banc s'il existe, sinon relevé commun ; rien sinon. */
export function releveDe(tool: TestedTool, releveCommun: string) {
  if (tool.releveBanc) return { ...tool.releveBanc, propre: true };
  return { stars: tool.stars, lastPush: tool.lastPush, le: releveCommun, propre: false, depot: tool.depot };
}

export const STATUS_LABELS: Record<ToolStatus, string> = {
  tested: "Testé",
  "to-test": "À tester",
  browsed: "Sur le radar",
};

export const STATUS_ACCENTS: Record<ToolStatus, string> = {
  tested: "border-claude/40 bg-claude/5",
  "to-test": "border-amber-500/30 bg-amber-500/5",
  browsed: "border-white/10 bg-paper-elevated",
};

export const STATUS_DOTS: Record<ToolStatus, string> = {
  tested: "bg-claude",
  "to-test": "bg-amber-400",
  browsed: "bg-ink-muted",
};

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  plugin: "Plugin",
  mcp: "MCP",
  skill: "Skill",
  tool: "Tool",
  framework: "Framework",
};

/**
 * L126 — badge de verdict : le texte porte le sens, la forme le double (glyphe et bord), la couleur vient
 * en dernier (Nielsen 6 ; WCAG 1.4.1). Textes en jetons opaques ≥ 4,5:1 sur le fond des cartes, bords ≥ 3:1
 * (tests/l126-carte-outil.e2e.test.mjs).
 */
export const VERDICT_BADGES: Record<ToolVerdict | "aucun", { label: string; glyphe: string; classes: string }> = {
  adopt: { label: "adopt", glyphe: "✓", classes: "text-positive border-positive border-solid" },
  "adopt-conditionnel": { label: "adopt conditionnel", glyphe: "✓", classes: "text-positive border-positive border-dashed" },
  skillify: { label: "skillify", glyphe: "◆", classes: "text-claude-soft border-claude-soft border-solid" },
  "reject-watchlist": { label: "reject + watchlist", glyphe: "↻", classes: "text-caution border-caution border-dashed" },
  reject: { label: "reject", glyphe: "✕", classes: "text-negative border-negative border-dashed" },
  "reject-hard": { label: "reject hard", glyphe: "✕", classes: "text-negative border-negative border-double border-[3px]" },
  skip: { label: "skip", glyphe: "⊘", classes: "text-ink-muted border-ink-muted border-solid" },
  aucun: { label: "sans verdict", glyphe: "○", classes: "text-ink-muted border-ink-muted border-dotted" },
};
