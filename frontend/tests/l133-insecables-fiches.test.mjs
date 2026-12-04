// L133 — typographie française dans la SOURCE de toutes les fiches du catalogue Tools tested (src/data/tools-tested.ts
// et tools-tested-recents.ts) : vu en relecture de L101 le 04-12, la fiche unslop tenait ses « » et « 21,6 k » par
// des insécables, les autres non. Le middleware (L92, src/lib/ponctuation-haute.mjs) lie la ponctuation haute au
// rendu, mais pas les nombres ni les guillemets, et la source est relue telle quelle : elle porte les insécables.
//   - devant « : » : U+00A0 ; devant « ; ? ! » : fine insécable U+202F (mêmes signes que le middleware) ;
//   - après « et avant » : U+00A0 ;
//   - un nombre et son unité (k, Ko, Mo, %, s, px, $…), et les milliers (« 85 000 », « 7 939 ») : U+00A0, jamais
//     collés (« 95% », « 5h ») ni sans séparateur (« 31363 ») ; virgule décimale (« 0,65 », « 1,8 Go »), le symbole
//     monétaire après le nombre (« 0,10 $ ») ; les numéros de version gardent leur point (v3.1.1, Opus 4.7).
//   - les nombres au format français, comme les étoiles des cartes (formatEtoiles) : « 26,8 k étoiles », jamais
//     « 26.8k », « 28k » ni « stars » (suite du 04-12 : trois descriptions écrivaient encore à l'anglaise).
// Le code entre `…` (rendu en <code>) reste tel quel : il se copie comme il est écrit.
// Le détecteur (`ecartsInsecables`) vit dans tests/lib/typo-fr.mjs : la garde des études de cas
// (l133-etudes-format.e2e.test.mjs) en partage les règles de format des nombres.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testedTools } from '../src/data/tools-tested.ts';
import { inlineCodeHtml } from '../src/lib/inline-code.mjs';
import { ecartsInsecables, ecartsFormatAnglais } from './lib/typo-fr.mjs';

const NBSP = '\u00a0';
const FINE = '\u202f';

test('L133 — le détecteur voit chaque espace sécable et laisse passer le code, les ratios et les noms de commande', () => {
  assert.deepEqual(ecartsInsecables(`Verdict${NBSP}: oui${FINE}; vraiment${FINE}? Oui${FINE}! «${NBSP}x${NBSP}» 21,6${NBSP}k, 85${NBSP}000, 16${NBSP}s, 40${NBSP}%.`), []);
  // Code, ratios, noms de commande : rien à lier.
  assert.deepEqual(ecartsInsecables('`a ? b : c ; d` contrastes 2,2:1, /sc:*, llama3.1:8b, 2 skills, 26 et 10'), []);
  const un = (t) => ecartsInsecables(t).length;
  assert.equal(un('Verdict : oui'), 1, 'espace ordinaire devant « : »');
  assert.equal(un(`Verdict${FINE}: oui`), 1, 'fine insécable devant « : » (L132 : régression)');
  assert.equal(un('oui ; non'), 1);
  assert.equal(un(`oui${NBSP}; non`), 1, 'U+00A0 devant « ; » : la fine est attendue');
  assert.equal(un('quoi ?'), 1);
  assert.equal(un('ah !'), 1);
  assert.equal(un('Verdict: oui'), 1, 'deux-points collés au mot');
  assert.equal(un('« x »'), 2);
  assert.equal(un('21,6 k étoiles'), 1);
  assert.equal(un('188 MB'), 1);
  assert.equal(un('40 %'), 1);
  assert.equal(un('0,51 $'), 1);
  assert.equal(un('85 000 skills'), 1);
  // Nombres à l'anglaise (suite L133 du 04-12).
  assert.equal(un('26.8k étoiles'), 2, 'point décimal et « k » collé');
  assert.equal(un('28k étoiles'), 1);
  assert.equal(un('Gemini 2M'), 1);
  assert.equal(un(`6,2${NBSP}k stars`), 1, '« stars »');
  assert.equal(un(`2.3${NBSP}k étoiles`), 1);
  assert.equal(un('32k tokens'), 1);
  // Versions et noms de modèle ne sont pas des nombres : rien à signaler.
  assert.deepEqual(ecartsInsecables(`v0.8.0, 3.7-alpha, llama3.1:8b, qwen3:32b, 26,8${NBSP}k étoiles, 2${NBSP}M`), []);
});

// 3e passe (revue Codex du 04-12) : un cas par motif que la garde laissait passer ; chacun rouge avant le durcissement.
const signale = (texte, motif) => {
  const e = ecartsInsecables(texte);
  assert.ok(e.some((x) => x.startsWith(motif)), `« ${texte} » : « ${motif} » attendu, vu ${JSON.stringify(e)}`);
};

test('L133 — unité collée au nombre, sans aucune espace', () => {
  for (const t of ['188MB', '5h/hebdo', '95% reduction', '60-90% de tokens', '-80% tokens', '4,7s', '120ms', '3min', '12px', '9€']) {
    signale(t, 'unité collée au nombre');
  }
  // Tenue : U+00A0 entre le nombre et l'unité ; les noms qui finissent par une lettre d'unité ne sont pas des unités.
  assert.deepEqual(ecartsInsecables(`188${NBSP}MB, 5${NBSP}h, 95${NBSP}%, -80${NBSP}%, 4,7${NBSP}s, H100, e2e, i18n, 2xs`), []);
});

test('L133 — point décimal à l\'anglaise, quel que soit ce qui suit', () => {
  for (const t of ['risk 0.65, output', `Footprint 1.8${NBSP}GB.`, '0.22s', '97.9%', `build 4.7${NBSP}s`, 'Opus 4.7 pour 1.5 fois']) {
    signale(t, 'point décimal à l\'anglaise');
  }
  assert.equal(ecartsInsecables('0.22s').length, 2, 'point décimal ET unité collée');
  // Versions : collées à une lettre ou un trait, à plusieurs points, suivies d'un trait, ou après un nom de produit.
  assert.deepEqual(ecartsInsecables('v3.1.1, + 3.6.30 —, 0.20.0-next, FSL-1.1-Apache-2.0, Apache 2.0, CC BY 4.0, Opus 4.7, Sonnet 4.6, React 19.3, Zig 0.16, axe-core 4.12'), []);
});

test('L133 — symbole monétaire devant le nombre', () => {
  signale('pour ~$0.10 (cache)', 'symbole monétaire devant le nombre');
  signale('pour ~$0.10 (cache)', 'point décimal à l\'anglaise');
  assert.deepEqual(ecartsInsecables(`pour 0,10${NBSP}$ environ`), []);
});

test('L133 — milliers non groupés ou groupés par une autre espace que U+00A0', () => {
  for (const t of ['7939 edges', '6000 lignes', '31363 lignes', '106000 étoiles']) signale(t, 'milliers non groupés');
  signale(`85${FINE}000`, 'milliers séparés par autre chose');
  signale('85 000', 'milliers séparés par autre chose');
  // Tenu : U+00A0 ; libres : années et dates, ports, nom de produit, nombres de moins de quatre chiffres.
  assert.deepEqual(ecartsInsecables(`7${NBSP}939 edges, 31${NBSP}363 lignes, en 2026, le 2026-09-18, port 8181, ports 3456/3458, port 24843, RTX 5090, 929 nodes`), []);
  assert.deepEqual(ecartsInsecables(`ports 80 et 3002, TCP 5701, erreur 1033, EPSG 4326, i9-14900KF, 9900X, 1440${NBSP}px, 1440 et 390${NBSP}px, 3740×2300${NBSP}px, #1234`), []);
});

test('L133 — signe collé au mot qui le suit, ou espace sécable avant l\'insécable', () => {
  signale(`Noté:«${NBSP}oui${NBSP}»`, 'signe collé au mot qui le suit');
  signale('(vraiment!)', 'signe collé au mot qui le suit');
  signale('oui;non', 'signe collé au mot qui le suit');
  signale(`Verdict ${NBSP}: oui`, 'espace autre que U+00A0 devant « : »');
  signale(`oui ${FINE}; non`, 'espace autre que U+202F devant « ; ? ! »');
  assert.deepEqual(ecartsInsecables(`Noté${NBSP}: «${NBSP}oui${NBSP}» (vraiment${FINE}!) /sc:*`), []);
});

test('L133 — code entre accents graves et URL : intacts, sans insécable, et la prose autour reste lue', () => {
  signale(`lance \`npx${NBSP}vibe-kanban\``, 'insécable dans du code entre accents graves');
  signale(`lance \`npm${FINE}test\``, 'insécable dans du code entre accents graves');
  // Un accent grave collé entre deux lettres est une apostrophe, pas du code : la prose qui suit est lue.
  signale('L’exemple We`re ! Utilise `npm test`.', 'espace autre que U+202F devant « ; ? ! »');
  signale(`voir https://example.test/a${NBSP}/b`, 'insécable dans une URL');
  // Une URL n'est pas de la prose : « stars » ou « : » y restent ; l'insécable qui la suit devant « : » est permise.
  assert.deepEqual(ecartsInsecables(`voir https://example.test/stars?x=1:2${NBSP}: \`npx vibe-kanban\``), []);
});

test('L133 — toutes les fiches du catalogue Tools tested portent leurs espaces insécables', () => {
  assert.ok(testedTools.length >= 40, `seulement ${testedTools.length} fiches`);
  const fautes = testedTools.flatMap((t) =>
    ['name', 'description'].flatMap((champ) => ecartsInsecables(t[champ]).map((e) => `${t.id}.${champ} — ${e}`)));
  assert.deepEqual(fautes, [], `${fautes.length} écart(s) :\n${fautes.join('\n')}`);
  // La garde voit bien les fiches : des insécables y sont, devant « : » comme dans les nombres.
  const tout = testedTools.map((t) => t.description).join('\n');
  for (const tenu of [`Verdict${NBSP}:`, `21,6${NBSP}k`, `85${NBSP}000`, `«${NBSP}`]) assert.ok(tout.includes(tenu), `« ${tenu} » absent`);
});

// 4e passe (2e revue Codex du 04-12) : chaque trou prouvé par injection a son cas, rouge sur la garde de la 3e passe ;
// à côté de chaque forme fautive, la forme juste la plus proche, qui passe.
const propre = (texte) => assert.deepEqual(ecartsInsecables(texte), [], `« ${texte} »`);

test('L133 — un point final, une virgule ou une plage ne masquent pas un point décimal', () => {
  signale('risk 0.65. Output', 'point décimal à l\'anglaise');
  signale('risk 0.65', 'point décimal à l\'anglaise');
  signale('de 0.65, puis', 'point décimal à l\'anglaise');
  assert.equal(ecartsInsecables('entre 0.65-0.75').filter((e) => e.startsWith('point décimal')).length, 2, 'les deux bornes de la plage');
  signale('une baisse de -0.5 point', 'point décimal à l\'anglaise');
  propre('risk 0,65. Output');
  propre('entre 0,65-0,75');
  // Une version en fin de phrase garde son point : plusieurs points, ou « v ».
  assert.deepEqual(ecartsInsecables('passe à la v3.5. Puis à la 3.6.30. Ligne 3.6.x. Et claude-3.5-sonnet.'), []);
});

test('L133 — un numéro de version après un nom de produit n\'est pas un point décimal', () => {
  for (const t of ['Vue 3.5', 'Vue 3.5.', 'Astro 7.4, Vite 8.3 et TypeScript 6.0', 'WCAG 2.2', 'Python ≥3.11', `Python ≥${NBSP}3.11`, 'versions 1.8', 'CC BY-NC-SA 4.0', 'llama 3.1']) {
    assert.deepEqual(ecartsInsecables(t), [], `« ${t} »`);
  }
  // Le nom ne couvre que le nombre qui le suit, et pas un mot qui finit comme lui.
  signale('Vue 3.5 pour 1.5 fois', 'point décimal à l\'anglaise');
  signale('Revue 3.5', 'point décimal à l\'anglaise');
  signale('vue 3.5', 'point décimal à l\'anglaise');
});

test('L133 — milliers séparés par une virgule', () => {
  for (const t of ['6,000 lignes', '31,363 lignes', '1,234,567 octets']) signale(t, 'milliers séparés par une virgule');
  propre(`6${NBSP}000 lignes`);
  // Une décimale française à trois chiffres commence par 0 ; un ratio garde sa virgule.
  assert.deepEqual(ecartsInsecables('p = 0,125 et 2,2:1'), []);
});

test('L133 — une quantité qui ressemble à une année reste une quantité', () => {
  for (const t of ['2026 lignes', `2026${NBSP}lignes`, 'un fichier de 1999 octets', '6000.', '7939, puis']) signale(t, 'milliers non groupés');
  propre(`2${NBSP}026 lignes`);
  // Une année se reconnaît à son contexte : mois, préposition, date ISO, plage, parenthèse, fin de titre, mot-outil.
  propre('en 2026, depuis 2025 cadence mesure, octobre 2026 lignes comprises, le 2026-09-18, 2025-2026, (créé 2025), le T-Rex de 1993 et la licence 2024 qui change, token-optimizers-2026');
  assert.deepEqual(ecartsInsecables('Token optimizers 2026\nSuite'), []);
});

test('L133 — deux espaces, ou une autre espace, entre un nombre et son unité ou ses milliers', () => {
  for (const t of ['95  %', `95 ${NBSP}%`, `95${NBSP} %`, `95${NBSP}${NBSP}%`, '95\t%', `95${FINE}%`, `21,6  k`, `4,7 ${NBSP}s`]) {
    signale(t, 'nombre séparé de son unité par autre chose');
  }
  for (const t of ['85  000', `85 ${NBSP}000`, `85${NBSP}${NBSP}000`]) signale(t, 'milliers séparés par autre chose');
  assert.deepEqual(ecartsInsecables(`95${NBSP}%, 21,6${NBSP}k, 4,7${NBSP}s, 85${NBSP}000, 26 et 10, 2 skills`), []);
});

test('L133 — une heure s\'écrit « 20 h 42 », comme le formateur de dates du site', () => {
  for (const t of ['à 22h45', '22h00 → 22h45', 'vers 6h30']) signale(t, 'heure collée');
  assert.deepEqual(ecartsInsecables(`à 22${NBSP}h${NBSP}45, vers 6${NBSP}h, sha256, 1h2m`), []);
});

test('L133 — insécable au bord d\'un extrait de code : le rendu perdrait son <code>', () => {
  const bord = `lance \`npx vibe-kanban${NBSP}\` puis lis`;
  // Le défaut, tel que Codex l'a vu : le rendu n'a plus de <code> et affiche les accents graves.
  assert.ok(!inlineCodeHtml(bord).includes('<code>') && inlineCodeHtml(bord).includes('`'));
  for (const t of [bord, `lance \`${NBSP}npx vibe-kanban\``, `lance \`npx vibe-kanban${FINE}\``, `lance \`${FINE}npm test\``]) {
    signale(t, 'insécable dans du code entre accents graves');
  }
  // L'insécable qui lie l'extrait à la prose (guillemets, deux-points) reste dehors : rien à signaler.
  propre(`«${NBSP}\`npx vibe-kanban\`${NBSP}» et \`npm test\`${NBSP}: \`a\`${FINE}; \`b\``);
  assert.ok(inlineCodeHtml(`«${NBSP}\`npx vibe-kanban\`${NBSP}»`).includes('<code>npx vibe-kanban</code>'));
});

test('L133 — URL altérée par une insécable, avec ou sans schéma, et ponctuation qui suit une URL', () => {
  signale(`voir https://example.test${NBSP}:8443/path`, 'insécable dans une URL');
  signale(`voir https://example.test/a${FINE}?x=1`, 'insécable dans une URL');
  signale(`voir https://example.test/a${NBSP}b`, 'insécable dans une URL');
  signale(`l'API kodza.dev/api${NBSP}/mcp répond`, 'insécable dans une adresse ou un chemin');
  signale(`l'API kodza.dev/${NBSP}api répond`, 'insécable dans une adresse ou un chemin');
  // Le masque de l'URL s'arrête avant la ponctuation qui la termine : elle reste de la prose.
  signale('Voir https://example.test/docs!', 'aucune espace devant le signe');
  signale('Voir https://example.test/docs ?', 'espace autre que U+202F devant « ; ? ! »');
  signale('Voir https://example.test/docs: oui', 'aucune espace devant le signe');
  assert.deepEqual(ecartsInsecables(`Voir https://example.test/docs${FINE}! Puis https://example.test:8443/path?x=1${NBSP}: oui (https://example.test/a). «${NBSP}/sc:*${NBSP}» et kodza.dev/api/mcp.`), []);
});

test('L133 — espace sécable en trop dans les guillemets, symbole monétaire en tête', () => {
  assert.equal(ecartsInsecables(`«${NBSP} oui ${NBSP}»`).length, 2);
  signale(`«${NBSP} oui${NBSP}»`, 'pas de U+00A0 seule après');
  signale(`«${NBSP}oui ${NBSP}»`, 'pas de U+00A0 seule avant');
  for (const t of ['€0,10', '€ 10', '$10', '£5']) signale(t, 'symbole monétaire devant le nombre');
  propre(`«${NBSP}oui${NBSP}» pour 0,10${NBSP}€`);
});

test('L133 — format anglais seul (études de cas) : les nombres, pas les insécables', () => {
  for (const [t, motif] of [
    ['6.1k★', 'point décimal'], ['6.1k★', 'nombre collé à « k »'], ['106k★', 'unité collée'], ['400★', 'unité collée'],
    ['~10k$/an', 'unité collée'], ['14h de marathon', 'unité collée'], ['100% local', 'unité collée'], ['budget à $10', 'symbole monétaire'],
    ['~€47/mois', 'symbole monétaire'], ['106 mille stars', '« stars »'], ['Stars + activité', '« stars »'], ['16692 lignes', 'milliers non groupés'],
    ['6,000 lignes', 'milliers séparés par une virgule'], ['Gemini 2M', 'nombre collé à « k »'], ['11k msg/min', 'nombre collé à « k »'],
  ]) {
    const e = ecartsFormatAnglais(t);
    assert.ok(e.some((x) => x.startsWith(motif)), `« ${t} » : « ${motif} » attendu, vu ${JSON.stringify(e)}`);
  }
  // Tenu, et ce qui n'est pas un nombre : un chiffre dans un nom, un nom de jeu, une espace ordinaire (hors de ce niveau).
  assert.deepEqual(ecartsFormatAnglais(`6,1${NBSP}k étoiles, 106${NBSP}k étoiles, 10${NBSP}000${NBSP}$/an, 14 h, 100 %, k3s, K8s, e2e, warhammer40k, Warhammer 40K, « x » : oui, superstars, 5-stars`), []);
});

// Les injections de la revue Codex, rejouées sur les vraies fiches (en mémoire) : chacune laissait la garde verte.
test('L133 — chaque régression injectée dans une vraie fiche est vue', () => {
  const fiche = (id) => testedTools.find((t) => t.id === id).description;
  for (const [id, tenu, fautif, motif] of [
    ['code-review-graph', '0,65', '0.65. Output', 'point décimal'],
    ['code-review-graph', '0,65', '0.65-0.75', 'point décimal'],
    ['code-review-graph', `6${NBSP}000`, '6,000', 'milliers séparés par une virgule'],
    ['token-savior', `31${NBSP}363 lignes`, '2026 lignes', 'milliers non groupés'],
    ['ooples-token-optimizer-mcp', `95${NBSP}%`, '95  %', 'nombre séparé de son unité'],
    ['vibe-kanban', '`npx vibe-kanban`', `\`npx vibe-kanban${NBSP}\``, 'insécable dans du code'],
    ['kodza', 'kodza.dev/api/mcp', `kodza.dev/api${NBSP}/mcp`, 'insécable dans une adresse ou un chemin'],
    ['kodza', 'kodza.dev/api/mcp', `https://example.test${NBSP}:8443/path`, 'insécable dans une URL'],
    ['kodza', 'hébergé (kodza.dev/api/mcp)', 'hébergé (voir https://example.test/docs!)', 'signe collé au mot qui le suit'],
  ]) {
    const d = fiche(id);
    assert.ok(d.includes(tenu), `${id} : « ${tenu} » absent de la fiche`);
    assert.deepEqual(ecartsInsecables(d), [], `${id} : fiche propre avant injection`);
    const e = ecartsInsecables(d.replace(tenu, fautif));
    assert.ok(e.some((x) => x.startsWith(motif)), `${id} : « ${fautif} » injecté, « ${motif} » attendu, vu ${JSON.stringify(e)}`);
  }
  // Une version après un nom de produit, injectée dans une fiche, ne fait pas de bruit.
  assert.deepEqual(ecartsInsecables(`${fiche('kodza')} Vue 3.5.`), []);
});
