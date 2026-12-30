// L91 — rédaction de /videos (revue UX de L90), mesurée sur le site CONSTRUIT
// (`npx astro build` avant ; « skip » du test navigateur sans playwright-core/Chromium). Avant L91 :
//  1. les cartes BenBK et Julien Snsn disaient « suivie par Sylvain » ET « Recommandation de Sylvain » (Nielsen 8) ;
//  2. l'encadré mêlait « suivies par Sylvain » et « on liste celles qu'on regarde » (Nielsen 4) ;
//  3. la revue notait qu'à 390 px cocher un filtre faisait remonter son libellé de 435 px. Mesure de L91
//     (getBoundingClientRect avant/après) : le filtre visible ne bouge pas ; le saut venait du clic de l'outil
//     de mesure, qui fait d'abord défiler un filtre hors de l'écran jusqu'au milieu de la fenêtre (sous la
//     ligne de flottaison à 390 × 844, le filtre est à ~900 px du haut). Le test touche donc le filtre là où
//     il est vu (souris aux coordonnées, sans défilement automatique) et vérifie qu'il reste en place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, setupBrowser, pageStable, settleAfterScroll } from './lib/e2e-dist.mjs';
import { pagesDeFront } from './lib/de-front.mjs';

const main = () => {
  const h = readFileSync(join(DIST, 'videos', 'index.html'), 'utf8');
  return h.slice(h.indexOf('<main'), h.lastIndexOf('</main>')).replace(/&#39;|&#x27;/g, "'").replace(/\s+/g, ' ');
};

test('L91 (1, 2) — « Sylvain » une fois par carte, encadré à la troisième personne', () => {
  const m = main();
  assert.doesNotMatch(m, /suivies? par Sylvain/);
  assert.doesNotMatch(m, /\bon liste\b|qu'on regarde/);
  assert.match(m, /Sylvain liste celles qu'il regarde réellement/);
  // Chaque description de carte rendue qui recommande : « Sylvain » une seule fois (5 cartes françaises).
  const descriptions = [...m.matchAll(/>([^<>]*Recommandation de Sylvain\.)</g)].map((x) => x[1]);
  assert.equal(descriptions.length, 5, descriptions.join('\n'));
  for (const d of descriptions) assert.equal(d.match(/Sylvain/g).length, 1, d);
});

// L130 — l'espace avant le tiret de l'encadré reste insécable : sans lui, « — pas une couverture… »
// peut ouvrir une ligne au téléphone. Lu dans le HTML brut (`main()` replie \u00a0 en espace ordinaire).
test('L130 — encadré : espace insécable avant le tiret après « recommandations personnelles »', () => {
  const h = readFileSync(join(DIST, 'videos', 'index.html'), 'utf8');
  assert.match(h, /recommandations personnelles<\/strong>(?:&nbsp;|&#160;|&#xa0;|\u00a0)— pas une couverture/i);
});

// L91 (3), élargi par L130 : cocher une pastille de type (« Chaîne ») faisait apparaître sa coche (14 px + écart
// de 6 px) et poussait ses voisines (« Vidéo » +20 px à droite, à 390 et 1280 px). La place de la coche est
// désormais réservée à l'état inactif. On mesure TOUS les filtres visibles (x, y, largeur, hauteur) avant le
// premier toucher puis après CHAQUE toucher, cochage comme décochage, à 320 et 390 px (filtre vu en bas, au
// milieu et en haut de l'écran) et à 1280 px. 2e passe de L130 (relecture du 03-12) : 320 px ajouté, décochage
// mesuré, enchaînement sans rechargement (cocher A, cocher B, décocher A), aucun défilement horizontal avec des
// filtres actifs, et la coche d'une pastille visible quand elle est active, invisible sinon (l'état actif ne
// repose pas sur la seule couleur, WCAG 1.4.1). Mutations essayées : coche en v-if (la pastille s'élargit :
// échec), coche jamais visible (échec de la coche à l'activation).
const LARGEURS = [
  [320, 568, [460, 280, 90]],
  [390, 844, [760, 400, 90]],
  [1280, 800, [400]],
];
const filtresDe = (page) => [
  ['Officiel Anthropic', () => page.getByLabel('Officiel Anthropic')],
  ['En français uniquement', () => page.getByLabel('En français uniquement')],
  ['Chaîne', () => page.getByRole('button', { name: /^Chaîne/ })],
  ['Vidéo', () => page.getByRole('button', { name: /^Vidéo/ })],
];
const NOMS = filtresDe(null).map(([n]) => n);

// Position à l'écran de chaque filtre (pastille, ou libellé qui porte la case).
async function mesurer(filtres) {
  const r = {};
  for (const [nom, trouver] of filtres) {
    r[nom] = await trouver().evaluate((e) => {
      const b = (e.closest('label') ?? e).getBoundingClientRect();
      return { x: b.x, y: b.y, l: b.width, h: b.height };
    });
  }
  return r;
}

// Écarts entre deux mesures, pour les filtres visibles (au moins en partie dans la fenêtre) avant le toucher.
function deplacements(avant, apres, hauteur, ou) {
  const ecarts = [];
  for (const [autre, a] of Object.entries(avant)) {
    if (a.y + a.h <= 0 || a.y >= hauteur) continue;
    const b = apres[autre];
    for (const k of ['x', 'y', 'l', 'h']) {
      if (Math.abs(b[k] - a[k]) > 0.5) ecarts.push(`${ou} : « ${autre} » ${k} ${a[k].toFixed(1)} → ${b[k].toFixed(1)}`);
    }
  }
  return ecarts;
}

// État d'un filtre : coché ou non et, pour une pastille, si sa coche est réellement vue : rendue, visibility
// « visible », opacité cumulée > 0, au moins 8 × 8 px, dans la pastille, et au moins un tracé (path, polyline,
// line) avec un trait (stroke ni « none » ni couleur du fond, épaisseur et opacité > 0), une géométrie non vide
// et au moins 4 × 4 px à l'écran dans la pastille (L131).
// (La case « Officiel Anthropic » est une case native : son état coché est dessiné par le navigateur.)
const etat = (trouver) => trouver().evaluate((e) => {
  if (e.type === 'checkbox') return { coche: e.checked };
  const s = e.querySelector('svg');
  const coche = e.getAttribute('aria-pressed') === 'true';
  if (!s) return { coche, cocheVue: false };
  let opacite = 1;
  for (let p = s; p; p = p.parentElement) {
    const c = getComputedStyle(p);
    opacite *= c.display === 'none' ? 0 : Number(c.opacity);
  }
  const r = s.getBoundingClientRect();
  const b = e.getBoundingClientRect();
  const cs = getComputedStyle(s);
  const fond = getComputedStyle(e).backgroundColor;
  // L131 : le trait se lit sur les tracés eux-mêmes (stroke calculé, hérité du <svg> ou posé sur le tracé), et
  // chaque tracé doit avoir une géométrie (getBBox) et une taille à l'écran (transformations comprises).
  const traceVu = (t) => {
    const ct = getComputedStyle(t);
    const g = t.getBBox();
    const rt = t.getBoundingClientRect();
    return ct.visibility === 'visible' && ct.stroke !== 'none' && ct.stroke !== fond
      && parseFloat(ct.strokeWidth) > 0 && Number(ct.strokeOpacity) > 0
      && Math.max(g.width, g.height) > 0 && rt.width >= 4 && rt.height >= 4
      && rt.left >= b.left && rt.right <= b.right && rt.top >= b.top && rt.bottom <= b.bottom;
  };
  const vue = cs.visibility === 'visible' && opacite > 0 && r.width >= 8 && r.height >= 8
    && r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom
    && [...s.querySelectorAll('path, polyline, line')].some(traceVu);
  return { coche, cocheVue: vue };
});

// Constat après un toucher : états attendus (`coches` : noms cochés), coche vue ⇔ pastille active, aucun filtre
// visible déplacé ni redimensionné par rapport à l'état initial, aucun défilement horizontal.
async function constater({ page, filtres, hauteur }, avant, coches, ou) {
  const ecarts = deplacements(avant, await mesurer(filtres), hauteur, ou);
  for (const [nom, trouver] of filtres) {
    const e = await etat(trouver);
    const attendu = coches.includes(nom);
    if (e.coche !== attendu) ecarts.push(`${ou} : « ${nom} » ${attendu ? 'non coché' : 'resté coché'}`);
    if ('cocheVue' in e && e.cocheVue !== e.coche) {
      ecarts.push(`${ou} : coche de « ${nom} » ${e.cocheVue ? 'vue alors que la pastille est inactive' : 'invisible alors que la pastille est active'}`);
    }
  }
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  if (sw > cw) ecarts.push(`${ou} : défilement horizontal (${sw} > ${cw} px)`);
  return ecarts;
}

// Touche le filtre `nom` là où il est vu (souris aux coordonnées, sans défilement automatique).
async function toucher({ page, filtres }, nom) {
  const h = await filtres.find(([n]) => n === nom)[1]().elementHandle();
  const [x, y] = await h.evaluate((e) => {
    const r = (e.closest('label') ?? e).getBoundingClientRect();
    return [r.x + 12, r.y + r.height / 2];
  });
  await page.mouse.click(x, y);
  await settleAfterScroll(page);
}

// Place le haut de l'élément renvoyé par `trouver` à `pos` px du haut de la fenêtre.
async function placer(page, trouver, pos) {
  const h = await trouver();
  await h.evaluate((e, pos) => scrollBy(0, e.getBoundingClientRect().top - pos), pos);
  await settleAfterScroll(page);
}

async function charger({ page, base }) {
  await page.goto(`${base}/videos/`, { waitUntil: 'load' });
  await pageStable(page);
}

// Chaque cas de `casDe(positions)` à chaque largeur, page rechargée à chaque cas, quelques pages de front (L150).
async function parLargeur(env, casDe, corps) {
  const cas = LARGEURS.flatMap(([largeur, hauteur, positions]) => casDe(positions).map((c) => ({ largeur, hauteur, c })));
  const ecarts = await pagesDeFront(env.browser, {}, cas, async (page, { largeur, hauteur, c }) => {
    await page.setViewportSize({ width: largeur, height: hauteur });
    const ctx = { page, base: env.base, filtres: filtresDe(page), hauteur, largeur };
    await charger(ctx);
    return corps(ctx, c);
  });
  return ecarts.flat();
}

test('L91 (3) / L130 — cocher puis décocher un filtre ne déplace aucun filtre visible (320, 390 et 1280 px)', { timeout: 240_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const ecarts = await parLargeur(env, (positions) => NOMS.flatMap((nom) => positions.map((pos) => ({ nom, pos }))), async (ctx, { nom, pos }) => {
    const r = [];
    const trouver = ctx.filtres.find(([n]) => n === nom)[1];
    const ou = `${ctx.largeur} px, « ${nom} » @${pos}`;
    await placer(ctx.page, async () => (await trouver().elementHandle()).evaluateHandle((e) => e.closest('label') ?? e), pos);
    const avant = await mesurer(ctx.filtres);
    r.push(...(await constater(ctx, avant, [], `${ou}, état initial`)));
    await toucher(ctx, nom);
    r.push(...(await constater(ctx, avant, [nom], `${ou}, coché`)));
    await toucher(ctx, nom);
    r.push(...(await constater(ctx, avant, [], `${ou}, décoché`)));
    return r;
  });
  assert.deepEqual(ecarts, []);
});

test('L130 — enchaînement sans rechargement (cocher A, cocher B, décocher A) : filtres immobiles, coche vue, pas de défilement horizontal', { timeout: 240_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const paires = NOMS.flatMap((a) => NOMS.filter((b) => b !== a).map((b) => [a, b]));
  const casDe = (positions) => paires.map(([a, b], i) => ({ a, b, position: positions[i % positions.length] }));
  const ecarts = await parLargeur(env, casDe, async (ctx, { a, b, position }) => {
    const r = [];
    // Haut du bloc des filtres à `pos`, ramené pour que tout le bloc tienne dans la fenêtre.
    const bloc = await ctx.filtres[0][1]().evaluate((e) => e.closest('label').parentElement.getBoundingClientRect().height);
    const pos = Math.min(position, ctx.hauteur - bloc - 8);
    await placer(ctx.page, async () => (await ctx.filtres[2][1]().elementHandle()).evaluateHandle((e) => e.parentElement), pos);
    const avant = await mesurer(ctx.filtres);
    for (const [nom, m] of Object.entries(avant)) {
      if (m.y < 0 || m.y + m.h > ctx.hauteur) r.push(`${ctx.largeur} px : « ${nom} » hors de la fenêtre avant l'enchaînement`);
    }
    const ou = `${ctx.largeur} px, @${pos}, A = « ${a} », B = « ${b} »`;
    await toucher(ctx, a);
    r.push(...(await constater(ctx, avant, [a], `${ou}, A coché`)));
    await toucher(ctx, b);
    r.push(...(await constater(ctx, avant, [a, b], `${ou}, A et B cochés`)));
    await toucher(ctx, a);
    r.push(...(await constater(ctx, avant, [b], `${ou}, A décoché`)));
    return r;
  });
  assert.deepEqual(ecarts, []);
});

// L131 (relecture Codex r2 de L130) — la mesure de la coche doit voir une coche SANS TRACÉ : `stroke: none`
// (sur le <svg> ou sur son <path>) donnait une coche « vue », la couleur « none » différant du fond ; une boîte
// <svg> de 14 px dont le <path> est réduit à rien aussi. On casse la coche de « Chaîne » active de quatre façons :
// chacune doit être vue comme invisible ; intacte, elle doit être vue.
const COCHES_CASSEES = [
  ['intacte', () => {}, true],
  ['stroke: none sur le <svg>', (s) => s.style.setProperty('stroke', 'none'), false],
  ['stroke: none sur le <path>', (s) => s.querySelector('path').style.setProperty('stroke', 'none'), false],
  ['<path> réduit à un point', (s) => s.querySelector('path').setAttribute('d', 'M12 12'), false],
  ['<path> mis à l\'échelle 0', (s) => s.querySelector('path').style.setProperty('transform', 'scale(0)'), false],
];
test('L131 — coche sans tracé (stroke: none, path vide ou réduit) : vue comme invisible', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const ctx = { page, base: env.base, filtres: filtresDe(page) };
  const chaine = ctx.filtres.find(([n]) => n === 'Chaîne')[1];
  const ecarts = [];
  for (const [nom, casser, vueAttendue] of COCHES_CASSEES) {
    await charger(ctx);
    await chaine().click();
    await chaine().evaluate((e, src) => (0, eval)(`(${src})`)(e.querySelector('svg')), casser.toString());
    const e = await etat(chaine);
    if (!e.coche) ecarts.push(`${nom} : « Chaîne » non cochée`);
    if (e.cocheVue !== vueAttendue) ecarts.push(`${nom} : coche ${e.cocheVue ? 'vue' : 'invisible'}`);
  }
  await context.close();
  assert.deepEqual(ecarts, []);
});
