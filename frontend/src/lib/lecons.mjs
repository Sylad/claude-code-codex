/**
 * L142 — leçons publiques de la page /ce-qu-on-apprend/. Source : un fichier JSON Lines (lecons-publiques.jsonl),
 * une leçon par ligne, champs fixes et tous obligatoires. Rien n'est deviné ni réécrit : une ligne non conforme
 * fait refuser tout le fichier, avec son numéro et la raison.
 *
 * Filtre privé : les motifs du Livre de bord (PRIVATE_PATTERNS), tout chemin absolu, et tout mot à majuscule
 * absent de NOMS_PERMIS. Limite : le premier mot d'une phrase porte toujours une majuscule, un nom propre placé
 * là, ou écrit en minuscules, n'est pas reconnu. La relecture de la source reste la première garde.
 *
 * Module pur : lu par scripts/lecons.mjs (production du JSON) et par la page (contrôle au build).
 */
import { PRIVATE_PATTERNS } from './livre-de-bord.ts';

/** @typedef {{ date: string, regle: string, quand: string, mecanisme: string, chiffre: string }} Lecon */
/** @typedef {{ releve: string, lecons: Lecon[] }} Releve */

export const TEXTES = /** @type {const} */ (['regle', 'quand', 'mecanisme', 'chiffre']);
export const CHAMPS = /** @type {const} */ (['date', ...TEXTES]);
/** Fenêtre publiée, jour du relevé compris. */
export const JOURS = 30;

/** Noms à majuscule permis : outils publics, leurs termes, sigles techniques. */
export const NOMS_PERMIS = new Set([
  'Claude', 'Code', 'Anthropic', 'Opus', 'Sonnet', 'Haiku', 'Fable', 'Codex', 'Ollama',
  'PreToolUse', 'PostToolUse', 'UserPromptSubmit', 'SessionStart', 'SessionEnd', 'Stop', 'SubagentStop', 'PreCompact',
  'Bash', 'Read', 'Edit', 'Write', 'Agent', 'Skill',
  'Git', 'GitHub', 'Actions', 'Dependabot', 'Docker', 'Kubernetes', 'ArgoCD', 'Degraded', 'Healthy', 'Synced', 'OutOfSync',
  'Cloudflare', 'Pages', 'Grafana', 'Prometheus', 'Linux', 'Node', 'Astro', 'Vue', 'Vite', 'Tailwind', 'TypeScript',
  'JavaScript', 'Python', 'Java', 'ESLint', 'Playwright', 'Chromium', 'Mermaid',
  'API', 'CI', 'CD', 'CLI', 'CPU', 'CSS', 'DNS', 'GPU', 'HTML', 'HTTP', 'HTTPS', 'IA', 'JSON', 'LLM', 'MCP', 'PR',
  'RAM', 'SDK', 'SQL', 'SSH', 'SVG', 'TSV', 'UI', 'URL', 'UX', 'WCAG', 'YAML',
]);

/** Deux segments ou plus, ou une racine du système seule ; « /clear » (commande) et les adresses https restent permis. */
const CHEMINS_ABSOLUS = [
  /file:\/\/\S*/iu,
  /(?<![\p{L}\d/.<])\/[\p{L}\d_.-]+\/[\p{L}\d_.-]*/u,
  /(?<![\p{L}\d/.<])\/(?:home|srv|root|etc|var|opt|mnt|media|tmp|usr|run|data|Users|Volumes)(?![\p{L}\d_-])/u,
  /(?<![\p{L}\d])[a-z]:\\\S*/iu,
];
const MOT_A_MAJUSCULE = /(?<![\p{L}\d_])\p{Lu}[\p{L}\d_]*/gu;
const DEBUT_DE_PHRASE = /(?:^|[.!?…]\s)[«"“(\s]*$/u;
/** Point d'initiale ou de civilité (« J. », « M. », « Dr. ») : il n'ouvre pas de phrase. */
const ABREVIATION = /(?<![\p{L}\d])(?:\p{Lu}|MM|Mme|Mmes|Mlle|Dr|Pr|Me)\.\s+$/u;

/** Jour calendaire « AAAA-MM-JJ » qui existe. @param {unknown} v @returns {v is string} */
export function estJour(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/** Jours écoulés de `a` à `b`. @param {string} a @param {string} b */
const ecart = (a, b) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/** Ce qui rend un texte impubliable. @param {string} texte @returns {string[]} */
export function problemesPrives(texte) {
  const t = texte.normalize('NFC');
  const out = [];
  const chemin = CHEMINS_ABSOLUS.map((re) => re.exec(t)).find(Boolean);
  if (chemin) out.push(`chemin privé « ${chemin[0]} »`);
  for (const re of PRIVATE_PATTERNS) {
    const m = re.exec(t);
    if (m && !chemin?.[0].includes(m[0])) out.push(`texte privé « ${m[0]} »`);
  }
  for (const m of t.matchAll(MOT_A_MAJUSCULE)) {
    const avant = t.slice(0, m.index);
    if (NOMS_PERMIS.has(m[0]) || (DEBUT_DE_PHRASE.test(avant) && !ABREVIATION.test(avant))) continue;
    out.push(`nom propre « ${m[0]} » hors des outils permis (reformuler, ou l'ajouter à NOMS_PERMIS de frontend/src/lib/lecons.mjs si c'est un outil public)`);
  }
  return out;
}

/** @param {Record<string, unknown>} o @param {string} champ @returns {string[]} */
function problemesTexte(o, champ) {
  if (!(champ in o)) return [`champ « ${champ} » manquant`];
  const v = o[champ];
  if (typeof v !== 'string' || !v.trim()) return [`champ « ${champ} » vide ou qui n'est pas un texte`];
  return problemesPrives(v).map((p) => `champ « ${champ} » : ${p}`);
}

/** @param {Record<string, unknown>} o @param {string} jour @returns {string[]} */
function problemesDate(o, jour) {
  if (!('date' in o)) return ['champ « date » manquant'];
  if (!estJour(o.date)) return [`date « ${o.date} » invalide (attendu : AAAA-MM-JJ)`];
  return ecart(o.date, jour) < 0 ? [`date « ${o.date} » après le jour du relevé (${jour})`] : [];
}

/** Ce qui empêche de publier une leçon ; vide = publiable. @param {unknown} o @param {string} jour @returns {string[]} */
export function problemesLecon(o, jour) {
  if (typeof o !== 'object' || o === null || Array.isArray(o)) return ['pas un objet JSON'];
  const lecon = /** @type {Record<string, unknown>} */ (o);
  const inconnus = Object.keys(lecon).filter((k) => !(/** @type {readonly string[]} */ (CHAMPS)).includes(k));
  return [
    ...inconnus.map((k) => `champ inconnu « ${k} » (permis : ${CHAMPS.join(', ')})`),
    ...problemesDate(lecon, jour),
    ...TEXTES.flatMap((c) => problemesTexte(lecon, c)),
  ];
}

/** @param {string} ligne @param {string} jour @returns {{ lecon?: Lecon, problemes: string[] }} */
function lireLigne(ligne, jour) {
  let o;
  try {
    o = JSON.parse(ligne);
  } catch {
    return { problemes: ['JSON illisible'] };
  }
  const problemes = problemesLecon(o, jour);
  return problemes.length > 0 ? { problemes } : { lecon: o, problemes };
}

/**
 * Le contenu de la page d'après la source : leçons des JOURS derniers jours, la plus récente en tête (à date
 * égale, l'ordre du fichier). Lève une erreur qui liste toutes les lignes refusées.
 * @param {string} source @param {string} jour jour du relevé @returns {Releve}
 */
export function produire(source, jour) {
  const lignes = source.replace(/^\uFEFF/, '').split(/\r?\n/)
    .map((texte, i) => ({ texte, n: i + 1 }))
    .filter((l) => l.texte.trim())
    .map((l) => ({ n: l.n, ...lireLigne(l.texte, jour) }));
  if (lignes.length === 0) throw new Error('aucune leçon dans la source');
  const refus = lignes.flatMap((l) => l.problemes.map((p) => `ligne ${l.n} : ${p}`));
  if (refus.length > 0) throw new Error(refus.join('\n'));
  const lecons = lignes
    .flatMap((l) => (l.lecon ? [l.lecon] : []))
    .filter((l) => ecart(l.date, jour) < JOURS)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(({ date, regle, quand, mecanisme, chiffre }) => ({ date, regle, quand, mecanisme, chiffre }));
  return { releve: jour, lecons };
}

/** Texte affiché : « » et un nombre ne se séparent pas du mot voisin en fin de ligne. @param {string} t */
export const lier = (t) => t.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»').replace(/(\d) (?=\p{L})/gu, '$1\u00a0');

/** Contrôle du JSON versionné, au build. @param {Releve} r @returns {string[]} */
export function problemesReleve(r) {
  if (!estJour(r?.releve) || !Array.isArray(r.lecons)) return ['relevé illisible'];
  return r.lecons.flatMap((l, i) => problemesLecon(l, r.releve).map((p) => `leçon ${i + 1} : ${p}`));
}
