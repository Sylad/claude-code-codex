// L92 (revue UX de L88 r4, m-g) — un signe « : ; ? ! » ne passe jamais seul en tête de ligne : la construction
// pose une espace insécable devant lui. Avant le lot : 406 cas en local (516 en prod) dès 100 % à 390 px selon la
// revue ; 1 491 relevés par ce test sur toutes les pages à 320, 390 et 768 px, texte à 100, 150 et 200 %.
// Avec m-d (« Document|ation » sans trait dans l'îlot de /learning) et les mineurs de la revue L88 r5 (oracle).
// Oracle : tests/lib/signes-en-tete.mjs, qui juge le rendu (premier glyphe de la ligne) sans rien savoir de la
// transformation. Lit le site CONSTRUIT : `npx astro build` avant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { DIST, attendreCesure, setupBrowser } from './lib/e2e-dist.mjs';
import { releverSignesEnTete } from './lib/signes-en-tete.mjs';
import { chargerImages, verifierCoupures } from './lib/coupures.mjs';

function pages(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return pages(p);
    return e.name === 'index.html' ? [`/${relative(DIST, dir).split(sep).join('/')}/`.replace(/^\/\/$/, '/')] : [];
  });
}
const ROUTES = pages(DIST);

test('aucun signe « : ; ? ! » seul en tête de ligne — toutes les pages, 320, 390 et 768 px, texte de 100 à 200 %', { timeout: 900_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  assert.ok(ROUTES.length > 40, `dist incomplet (${ROUTES.length} pages) : lancer astro build`);
  const fautes = [];
  let vus = 0;
  for (const width of [320, 390, 768]) {
    const context = await env.browser.newContext({ viewport: { width, height: 844 } });
    const page = await context.newPage();
    for (const route of ROUTES) {
      await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]:not([client="visible"])'), null, { timeout: 30_000 });
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      for (const n of [100, 150, 200]) {
        await page.evaluate((v) => { document.documentElement.style.fontSize = `${v}%`; }, n);
        await attendreCesure(page);
        const f = await page.evaluate(releverSignesEnTete);
        vus += f.length;
        for (const x of f) fautes.push(`${route} @${width}px ${n} % : « ${x.vu} » (${x.el})`);
      }
    }
    await context.close();
  }
  t.diagnostic(`signes seuls en tête de ligne : ${vus}`);
  assert.deepEqual(fautes.slice(0, 40), [], `${fautes.length} signe(s) seul(s) en tête de ligne`);
});

// Revue UX de L88 r4, m-d : « Document|ation » coupé sans trait dans l'îlot Vue de /learning (LearningCatalog)
// à 320 px texte 175-200 % et 768 px 200 %, dans un Chrome sans dictionnaire de césure. Ici, le navigateur
// sans dictionnaire est simulé : `hyphens: auto` y vaut `manual` (aucune coupure au dictionnaire). Oracle de
// L88 (tests/lib/coupures.mjs) : toute coupure d'un mot doit montrer un trait dessiné.
const SANS_DICTIONNAIRE = '[data-cesure], [data-cesure] * { -webkit-hyphens: manual !important; hyphens: manual !important; }';

test('m-d : dans l\'îlot de /learning, sans dictionnaire de césure, aucun mot coupé sans trait (320 px 175 et 200 %, 768 px 200 %), « Documentation » compris', { timeout: 300_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const fautes = [];
  let documentation = 0;
  for (const [width, tailles] of [[320, [175, 200]], [768, [200]]]) {
    const context = await env.browser.newContext({ viewport: { width, height: 844 } });
    const page = await context.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') erreurs.push(m.text()); });
    await page.goto(`${env.base}/learning/`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), null, { timeout: 30_000 });
    await page.addStyleTag({ content: SANS_DICTIONNAIRE });
    await chargerImages(page);
    for (const n of tailles) {
      await page.evaluate((v) => { document.documentElement.style.fontSize = `${v}%`; }, n);
      await attendreCesure(page);
      // « Documentation » ne tient pas sur sa ligne : sans quoi le cas de la revue ne serait pas mesuré.
      documentation += await page.evaluate(() => {
        const a = [...document.querySelectorAll('astro-island h3 a')].find((x) => x.textContent.includes('Documentation'));
        const r = document.createRange();
        r.selectNodeContents(a);
        return new Set([...r.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size > 1 ? 1 : 0;
      });
      const f = await verifierCoupures(page, { exempter: (c) => !c.ilot });
      for (const x of f) fautes.push(`@${width}px ${n} % : ${x}`);
    }
    // Le catalogue filtré (Vue réécrit la liste) : le repli suit, le nom accessible reste le texte écrit.
    await page.fill('#learning-recherche', 'documentation');
    await attendreCesure(page);
    for (const x of await verifierCoupures(page, { exempter: (c) => !c.ilot })) fautes.push(`@${width}px filtré : ${x}`);
    const nom = await page.locator('astro-island h3 a', { hasText: 'Documentation' }).first().evaluate((a) => {
      const copie = a.cloneNode(true);
      copie.querySelectorAll('[aria-hidden="true"]').forEach((x) => x.remove());
      return copie.textContent.trim();
    });
    assert.equal(nom, 'Claude Code Documentation', `@${width}px : nom accessible du titre`);
    await page.fill('#learning-recherche', '');
    await attendreCesure(page);
    assert.deepEqual(erreurs, [], `@${width}px : erreurs dans la page`);
    await context.close();
  }
  assert.ok(documentation > 0, 'le titre « Claude Code Documentation » tient sur une ligne : le cas m-d n\'est pas mesuré');
  assert.deepEqual(fautes, []);
});

// Les deux oracles sur des cas écrits à la main. Oracle de L88 (tests/lib/coupures.mjs), revue L88 r5 : il ne
// lit plus de liste fermée de mots recopiée du script (« htmls|pan » y passait) et la fin de sigle demande un
// sigle (« O|Auth » y passait).
test('les oracles voient un signe seul en tête de ligne, « htmls-pan » hors syllabe et « O|Auth » sans trait', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const page = await env.browser.newPage({ viewport: { width: 600, height: 600 } });
  const poser = (corps) => page.setContent(`<html lang="fr"><body style="margin:0;background:#111;color:#eee;font:20px/1.4 sans-serif">${corps}</body></html>`);
  const bloc = (texte, largeur) => `<p style="width:${largeur}px;overflow-wrap:anywhere">${texte}</p>`;
  const largeur = async (texte) => Math.ceil(await page.evaluate((x) => {
    const s = document.createElement('span');
    s.style.cssText = 'font:20px/1.4 sans-serif;white-space:pre';
    s.textContent = x;
    document.body.append(s);
    const w = s.getBoundingClientRect().width;
    s.remove();
    return w;
  }, texte)) + 4;
  // Signes en tête de ligne : l'espace ordinaire laisse passer le signe, l'insécable non ; un code n'est pas jugé.
  await poser('');
  // Ligne qui tient « Un Pourquoi » et pas le signe : il passe seul à la ligne, ou le mot passe avec lui.
  const l = await largeur('Un Pourquoi');
  for (const [corps, n, quoi] of [
    [bloc('Un Pourquoi ?', l), 1, 'espace ordinaire'],
    [bloc('Un Pourquoi\u202f?', l), 0, 'fine insécable'],
    [bloc('Une <strong>Note</strong> : oui', await largeur('Une Note')), 1, 'signe après un élément en ligne'],
    [bloc('Une <strong>Note</strong>\u00a0: oui', await largeur('Une Note')), 0, 'insécable après un élément en ligne'],
    [bloc('<strong>Note</strong> : oui', await largeur('Note')), 1, 'signe après un élément en ligne'],
    [bloc('<code>a ? b</code>', await largeur('a')), 0, 'code en ligne'],
    [bloc('?', l), 0, 'signe qui ouvre son bloc'],
  ]) {
    await poser(corps);
    assert.equal((await page.evaluate(releverSignesEnTete)).length, n, quoi);
  }
  const juger = async (corps) => { await poser(corps); return verifierCoupures(page); };
  const ligne = async (texte) => {
    const [g, d] = texte.split('\u00AD');
    return Math.max(await largeur(`${g}-`), await largeur(d));
  };
  for (const texte of ['htmls\u00ADpan', 'jdbcs\u00ADcope']) {
    const f = await juger(bloc(texte, await ligne(texte)));
    assert.ok(f.some((x) => /^césure hors syllabe/.test(x)), `${texte} : ${f}`);
  }
  for (const texte of ['html\u00ADspan', 'wms\u00ADlayer']) {
    assert.deepEqual(await juger(bloc(texte, await ligne(texte))), [], `${texte} : sigle détaché du mot suivant`);
  }
  assert.deepEqual(await juger(bloc('OAuth', await largeur('OAuth'))), [], 'OAuth entier');
  const f = await juger(bloc('O<wbr>Auth', await largeur('OAut')));
  assert.ok(f.some((x) => /^sans trait/.test(x)), `O|Auth sans trait : ${f}`);
  assert.deepEqual(await juger(bloc('UI<wbr>Kit', await largeur('UIKi'))), [], 'UI|Kit : coupure à la casse après un sigle');
  await page.close();
});
