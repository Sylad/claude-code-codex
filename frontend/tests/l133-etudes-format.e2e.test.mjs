// L133, 4e passe (revues Claude et Codex du 04-12) — les études de cas écrivent leurs nombres à la française. Mesuré
// sur le site CONSTRUIT (`npx astro build` avant) : la prose rendue de /case-studies/ et de chacune de ses pages
// (titre, description, <main> sans code ni schéma) ne porte plus aucun format anglais — « 6.1k★ », « 106k★ »,
// « 23.9k★ », « 10k$ », « $10 », « €47 », « 4.7s », « 97.9% », « 14h », « 31363 lignes », « stars ». Relevé avant :
// 219 écarts sur 23 pages ; après : 0. Règles : `ecartsFormatAnglais` de tests/lib/typo-fr.mjs (cas un à un dans
// l133-insecables-fiches.test.mjs). Les insécables (guillemets, unités, milliers) sont exigées depuis L138, par
// l138-etudes-insecables.e2e.test.mjs (`ecartsInsecables`, tout le détecteur).
// Hors contrôle : le code (<pre>, <code>), les schémas (svg, scripts) et une citation littérale d'un tiers marquée
// `<span data-texte-tiers>` (le libellé « 6k » d'un ancien axe, la promesse en anglais d'un outil).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { ecartsFormatAnglais, prosePage } from './lib/typo-fr.mjs';

const NBSP = ' ';
const RACINE = join(DIST, 'case-studies');
const lire = (page) => readFileSync(join(RACINE, page, 'index.html'), 'utf8');
const PAGES = ['', ...readdirSync(RACINE).filter((d) => existsSync(join(RACINE, d, 'index.html'))).sort()];

test('L133 — prosePage : titre, description et <main>, sans code, schéma ni citation de tiers', () => {
  const html = `<html><head><title>Titre 6.1k★</title><meta name="description" content="Desc &#38; 106k★"></head><body>
    <nav>menu 1.5k</nav><main><p>Prose 23.9k★ et 6,1&nbsp;<b>k</b> étoiles</p><pre>pre 4.7s</pre><code>code 97.9%</code>
    <svg><text>svg 0.5</text></svg><script>const x = 1.5;</script><span lang="en" data-texte-tiers>« +2.25 points »</span>
    <ul><li>un</li><li>deux 2026</li></ul></main><footer>pied 9.9k</footer></body></html>`;
  const prose = prosePage(html);
  for (const vu of ['Titre 6.1k★', 'Desc & 106k★', 'Prose 23.9k★', `6,1${NBSP}k étoiles`, 'un\ndeux 2026\n']) assert.ok(prose.includes(vu), `« ${vu} » absent de ${JSON.stringify(prose)}`);
  for (const hors of ['menu', 'pre 4.7s', 'code 97.9%', 'svg 0.5', '1.5', '2.25', 'pied']) assert.ok(!prose.includes(hors), `« ${hors} » lu`);
  // Titre, description et prose sont contrôlés tous les trois.
  assert.equal(ecartsFormatAnglais(prose).filter((e) => e.startsWith('unité collée')).length, 3);
});

test('L133 — aucune étude de cas n\'écrit un nombre à l\'anglaise', () => {
  assert.ok(PAGES.length >= 26, `seulement ${PAGES.length} pages sous /case-studies/`);
  const fautes = PAGES.flatMap((page) => ecartsFormatAnglais(prosePage(lire(page))).map((e) => `/case-studies/${page} — ${e.replace(/\n/g, '⏎')}`));
  assert.deepEqual(fautes, [], `${fautes.length} écart(s) :\n${fautes.join('\n')}`);
});

test('L133 — les formes relevées par la revue sont écrites à la française, et la garde les lit', () => {
  for (const [page, tenus, anciens] of [
    ['drona23-token-efficient', [`6,4${NBSP}k étoiles`], ['6.1k', '★']],
    ['claude-mem', [`124,6${NBSP}k étoiles`, `125${NBSP}000 étoiles ne suffisent pas`, 'Étoiles + activité'], ['106k', '★', 'stars', 'Stars']],
    ['token-optimizers-2026', [`6,4${NBSP}k étoiles`, `97,9${NBSP}%`, `0,22${NBSP}s`, `31${NBSP}363 lignes`], ['6.1k', '★', '97.9', '0.22s']],
    ['token-savior', [`1,3${NBSP}k étoiles`, `97,9${NBSP}%`, `-80${NBSP}%`], ['1.2k', '★', '97.9']],
    ['superclaude', [`24${NBSP}k étoiles`], ['23.9k', '★']],
    ['code-review-graph', [`33,3${NBSP}k étoiles`, `4,7${NBSP}s`, 'risk 0,65', `7${NBSP}939 edges`], ['32.5k', '★', '4.7s', '0.65', '7939']],
    ['alexgreensh-polyform', [`20${NBSP}000${NBSP}$ par mois`, `3,4${NBSP}k étoiles`, `12,5${NBSP}%`], ['10k$', '★', '12.5%']],
    ['ccproxy', [`359${NBSP}étoiles`, `Gemini 2${NBSP}M`], ['400★', '2M ']],
    ['claude-code-templates', [`35,3${NBSP}k étoiles`], ['33k', '★']],
    ['hermes-agent', [`10${NBSP}$ / mois`, `1–5${NBSP}$ / mois`], ['$10', '$1']],
    ['k8s-migration-overnight', [`~47${NBSP}€/mois`, `0${NBSP}€`, `22${NBSP}h.`, `22${NBSP}h${NBSP}45 → 23${NBSP}h${NBSP}15`], ['€47', '€0', '/mo)', '22h']],
    ['aetherwx-qa-harness', [`16${NBSP}692 lignes`], ['16692']],
    ['evatosorus', [`1${NBSP}536 pages HTML`, '24 vedettes'], ['1536 pages', '24 stars']],
  ]) {
    const prose = prosePage(lire(page));
    for (const tenu of tenus) assert.ok(prose.includes(tenu), `${page} : « ${tenu} » absent`);
    for (const ancien of anciens) assert.ok(!prose.includes(ancien), `${page} : « ${ancien} » encore écrit`);
  }
});

test('L133 — une forme anglaise remise dans une page construite est vue', () => {
  for (const [page, tenu, fautif, motif] of [
    ['drona23-token-efficient', `6,4${NBSP}k étoiles`, '6.1k★', 'point décimal'],
    ['claude-mem', `124,6${NBSP}k étoiles`, '106k★', 'nombre collé à « k »'],
    ['claude-mem', `125${NBSP}000 étoiles`, '106 mille stars', '« stars »'],
    ['alexgreensh-polyform', `20${NBSP}000${NBSP}$ par mois`, '20k$ par mois', 'unité collée'],
    ['hermes-agent', `10${NBSP}$ / mois`, '$10 / mois', 'symbole monétaire'],
    ['aetherwx-qa-harness', `16${NBSP}692 lignes`, '16692 lignes', 'milliers non groupés'],
    ['token-savior', `97,9${NBSP}%`, '97.9%', 'point décimal'],
  ]) {
    const html = lire(page).replaceAll(NBSP, '&nbsp;');
    const source = tenu.replaceAll(NBSP, '&nbsp;');
    assert.ok(html.includes(source), `${page} : « ${tenu} » absent du HTML`);
    const e = ecartsFormatAnglais(prosePage(html.replace(source, fautif)));
    assert.ok(e.some((x) => x.startsWith(motif)), `${page} : « ${fautif} » remis, « ${motif} » attendu, vu ${JSON.stringify(e)}`);
  }
});

test('L133 — les citations hors contrôle restent marquées, et il n\'y en a que quatre (L138)', () => {
  const marquees = PAGES.flatMap((page) => [...lire(page).matchAll(/<span\b[^>]*\sdata-texte-tiers\b[^>]*>([^<]*)<\/span>/g)].map((m) => `${page} ${m[1].replaceAll('&nbsp;', ' ').replaceAll(NBSP, ' ')}`));
  // La troisième est la citation d'un relevé bancaire, marquée depuis L18 (vouvoiement d'un tiers). La quatrième (L138)
  // reproduit le texte de l'app OL Companion, deux-points précédé d'une espace fine (L278) : hors règle U+00A0.
  assert.deepEqual(marquees.sort(), ['ecc « +2.25 quality points »', 'finance-tracker « 6k »', 'finance-tracker « vos autres comptes »', 'ol-companion Touch\u202f: Apple Arcade']);
});
