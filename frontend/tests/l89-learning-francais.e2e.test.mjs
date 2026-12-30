// L89 — /learning en français courant, suite de L82 (/videos) et L86 (« curés », « ship ») : anglicismes
// relevés au run de L86 (« tooling », « tag », « issue », « repo », « AI engineering », « patterns »,
// « Pair-bien »…). Mesuré sur le site CONSTRUIT (`npx astro build` avant) : texte visible du <main> hors
// articles des flux (data-articles-flux : titres de tiers et résumés du batch), plus le <title> et la description. Les noms
// propres (sources, produits, titres d'œuvres comme le livre « AI Engineering ») restent tels quels.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';

function texte() {
  const h = readFileSync(join(DIST, 'learning', 'index.html'), 'utf8');
  const tete = [...h.matchAll(/<title>([^<]*)<\/title>|<meta[^>]+(?:name|property)="(?:description|og:description)"[^>]+content="([^"]*)"/g)]
    .map((m) => m[1] ?? m[2]).join(' ');
  let main = h.slice(h.indexOf('<main'), h.lastIndexOf('</main>'));
  main = main.replace(/<ul\b[^>]*\bdata-articles-flux\b[^>]*>[\s\S]*?<\/ul>/g, ' '); // articles des flux, sans liste imbriquée
  // Balises retirées sans expression régulière (sonarjs/super-linear-regex) : chaque morceau après « < »
  // perd ce qui précède son « > ».
  const sansBalises = main.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ')
    .split('<').map((m, i) => (i === 0 ? m : m.slice(m.indexOf('>') + 1))).join(' ');
  return (tete + ' ' + sansBalises)
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;|&#160;|\u00a0|\u202f/g, ' ')
    .replace(/\s+/g, ' ');
}

// Noms propres qui contiennent un des mots cherchés : retirés du texte avant la recherche.
const NOMS_PROPRES = ['Anthropic Engineering', '« AI Engineering »', 'The Illustrated Transformer', 'Illustrated Guides'];

// Chaque mot a un équivalent français (mêmes choix que L82 : outillage, mot-clé, ticket, dépôt, méthodes…).
const ANGLICISMES = [
  /\btooling\b/i, /\btags?\b/i, /\bissues?\b/i, /\brepo\b/i, /\bAI engineering\b/i, /\bpatterns?\b/i,
  /\bPair-bien\b/i, /\bAI-(native|influencers?)\b/i, /\blive\b/i, /\bnews\b/i, /\bbatch\b/i, /\bhebdo\b/i,
  /\breleases?\b/i, /\blaunch(es)?\b/i, /\bupdates?\b/i, /\bpolicy\b/i, /\bposts?\b/i, /\binternals\b/i,
  /\bagentic\b/i, /\bsandboxing\b/i, /\bresearch\b/i, /\bevals?\b/i, /\binstall\b/i, /\bsub-agents\b/i,
  /\bhands-on\b/i, /\blink-blog\b/i, /\blong-form\b/i, /\blabs\b/i, /\binfra\b/i, /\binterviews?\b/i,
  /\bpractitioner\b/i, /\bbuild\b/i, /\bPMs?\b/, /\bcompanies\b/i, /\breviews?\b/i, /\bboîte\b/i,
  /\bref\b/i, /\bcoding\b/i, /\bworkflows?\b/i, /\bLLMs?\b/, /\bprompting\b/i, /\bfundamentals\b/i,
  /\bLLM-as-judge\b/i, /\bactionnables?\b/i, /\bsystem[- ]design\b/i, /\bGenAI\b/, /\bapps?\b/i,
  /\ben prod\b/i, /\bdigest\b/i, /\bcatcher\b/i, /\bdrops?\b/i, /\bon-ramp\b/i, /\bdeep\b/i,
  /\bharness\b/i, /\bpipelines?\b/i, /\bengineering\b/i, /\btools\b/i,
  /\bdaily\b/i, /\billustrated\b/i,
];

test('L89 — aucun anglicisme relevé dans le texte de /learning', () => {
  const t = NOMS_PROPRES.reduce((acc, nom) => acc.split(nom).join(' '), texte());
  assert.ok(t.includes('Catalogue des sources'), 'texte de /learning introuvable (build à jour ?)');
  const trouves = ANGLICISMES.flatMap((re) => t.match(new RegExp(re.source, re.flags + 'g')) ?? []);
  assert.deepEqual(trouves, [], `anglicismes encore présents sur /learning : ${trouves.join(', ')}`);
});

test('L89 — noms propres, produits et titres d’œuvres restent tels quels', () => {
  const t = texte();
  for (const nom of [
    'Anthropic Engineering', '« AI Engineering »', 'The Illustrated Transformer', 'Agent SDK', 'GitHub Actions',
    'Simon Willison', 'Every — Chain of Thought', 'AINews (Latent Space)', 'Substack', 'RTK',
  ]) assert.ok(t.includes(nom), `« ${nom} » a disparu`);
});

test('L89 — le filtre s’appelle « Ingénierie » (1 source) et le libellé de la recherche dit « mot-clé »', () => {
  const t = texte();
  assert.match(t, /Ingénierie 1\b/);
  assert.match(t, /Rechercher une source \(auteur, sujet, mot-clé\)/);
});

// L89, 2e passe (revue UX du 2026-12-03, mineurs m1 à m4) : formulations reprises. Chaque ancienne tournure est
// refusée, la nouvelle exigée. L102 : l'encadré passé au vouvoiement (« Proposez-la ») tutoie, comme tout le site (L18).
test('L89 — formulations de la revue UX : « N’est plus », « exécution isolée », « Source primaire », tutoiement', () => {
  const t = texte();
  for (const [ancien, nouveau] of [
    [/(^|[^'’])Plus mis à jour/, "N'est plus mis à jour, mais reste incontournable"],
    [/isolation des agents/, 'exécution isolée (bac à sable)'],
    [/Source première/, 'Source primaire'],
    [/\bOuvre\b|Proposez/, 'Une source manque ? Propose-la par un ticket sur le dépôt'],
  ]) {
    assert.doesNotMatch(t, ancien);
    assert.ok(t.includes(nouveau), `« ${nouveau} » absent`);
  }
  // L102 : aucun vouvoiement dans le texte de la page (le site tutoie, L18 ; détecteur complet : l18-tutoiement).
  assert.deepEqual(t.match(/(?<!\p{L})(vous|votre|vos|Proposez)(?!\p{L})/giu) ?? [], []);
});
