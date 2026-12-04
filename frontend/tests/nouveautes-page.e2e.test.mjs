// L13 — page /nouveautes/ : contenu généré au build depuis nouveautes.json, lien dans la
// barre de navigation (bureau) et le menu du téléphone, visionneuse des captures,
// contraste, clavier et reflow à 320 px.
//
// Lit le site CONSTRUIT (frontend/dist) : lancer `npx astro build` avant. Les tests
// statiques échouent si dist est absent ou périmé ; les tests navigateur se mettent en
// « skip » sans playwright-core ni Chromium.
// CCC_E2E_SHOTS=<dossier> enregistre une capture de la page à 1440, 390 et 320 px.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, setupBrowser, contexteEntete, contrasteEntete, LARGEURS_ENTETE, ENTETE_NOUVEAUTES } from './lib/e2e-dist.mjs';
import { badgeLabel } from '../src/lib/news-badge.ts';
import { espacesOrdinaires, lierJourMois } from '../src/lib/jour-mois.mjs';


const DATA = JSON.parse(readFileSync(new URL('../public/nouveautes-data/nouveautes.json', import.meta.url), 'utf8'));
const PAGE = join(DIST, 'nouveautes', 'index.html');
const html = () => readFileSync(PAGE, 'utf8');

// ── Page construite ─────────────────────────────────────────────────────────
test('dist/nouveautes/index.html est construit, titré « Nouveautés »', () => {
  assert.ok(existsSync(PAGE), 'page absente : lancer `npx astro build`');
  assert.match(html(), /<title>Nouveautés · claude-code-codex<\/title>/);
  assert.match(html(), /<h1[^>]*>\s*Ce qui a changé\s*<\/h1>/);
});

// L48 — QA de L19 : la visionneuse portait une <img alt=""> sans src dans le HTML servi
// (requête vide / image cassée possible selon le navigateur, balise invalide).
test('R1 — aucune <img> sans src non vide dans la page construite (visionneuse comprise)', () => {
  const imgs = [...html().matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.ok(imgs.length > 0, 'aucune <img> trouvée : le test ne vérifie rien');
  for (const tag of imgs) {
    assert.match(tag, /\ssrc="[^"]+"/, `<img> sans src : ${tag}`);
  }
});

test('une entrée par nouveauté, dans l’ordre du JSON (la plus récente en haut), titre + date + texte + captures', () => {
  const page = html();
  const ids = [...page.matchAll(/<article[^>]*class="news-entry[^"]*"[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, DATA.entries.map((e) => e.slug));
  for (const e of DATA.entries) {
    const start = page.indexOf(`id="${e.slug}"`);
    // L92 : insécables devant « : ; ? ! » (src/lib/ponctuation-haute.mjs), attributs compris : lues comme des espaces.
    const block = espacesOrdinaires(page.slice(start, page.indexOf('</article>', start)));
    assert.ok(block.includes(`<time datetime="${e.date}"`), `${e.slug} : date absente`);
    const titre = espacesOrdinaires(e.title);
    assert.ok(block.includes(titre) || block.includes(titre.replace(/'/g, '&#39;')), `${e.slug} : titre absent`);
    assert.ok(block.includes(espacesOrdinaires(e.html.slice(0, 60))), `${e.slug} : texte absent`);
    for (const c of e.captures) {
      assert.ok(block.includes(`src="/nouveautes-data/${c}"`), `${e.slug} : capture ${c} absente`);
      assert.ok(existsSync(join(DIST, 'nouveautes-data', c)), `${c} non servie`);
    }
    assert.match(block, /<img [^>]*width="\d+"[^>]*height="\d+"/, `${e.slug} : dimensions des captures absentes`);
  }
});

// L81 : la date passe à la ligne entre ses mots (insécable, elle sortait de l'écran de 27 px à 320 px
// texte 200 %) ; aucun nombre n'est coupé (règle `time` du CSS, mesurée par tests/l12-gabarit-ux.e2e.test.mjs).
// L83 : « jour mois » dans une boîte en ligne (DateLongue.astro) : le jour ne reste pas seul en fin de
// ligne (tests/l83-dates-copier.e2e.test.mjs). L87 : insécable puis <wbr>, seule coupure de la boîte.
test('date par le formateur commun (« 1er octobre 2026 »), passe à la ligne entre ses mots', () => {
  assert.match(html(), /<time datetime="2026-10-01"[^>]*><span class="date-jour-mois">1er\u00a0<wbr><span class="date-mois">octobre<\/span><\/span> 2026<\/time>/);
  assert.doesNotMatch(html(), /<time [^>]*whitespace-nowrap/);
});

test('pas de doublon non habillé : dist/nouveautes-data/index.html absent', () => {
  assert.ok(!existsSync(join(DIST, 'nouveautes-data', 'index.html')));
});

test('la barre de navigation de toutes les pages mène à /nouveautes, active (aria-current) sur la page', () => {
  for (const p of ['index.html', 'about/index.html', 'case-studies/ruflo/index.html']) {
    assert.match(readFileSync(join(DIST, p), 'utf8'), /<a href="\/nouveautes"/, p);
  }
  assert.match(html(), /<a href="\/nouveautes"[^>]*aria-current="page"/);
  assert.doesNotMatch(readFileSync(join(DIST, 'about/index.html'), 'utf8'), /<a href="\/nouveautes"[^>]*aria-current/);
});

test('le pied de page mène aussi à /nouveautes, à côté d’« À propos »', () => {
  const page = readFileSync(join(DIST, 'index.html'), 'utf8');
  const footer = page.slice(page.indexOf('<footer'));
  assert.match(footer, /href="\/nouveautes"[^>]*>\s*Nouveautés/);
});

// ── Navigateur ──────────────────────────────────────────────────────────────

// Contraste WCAG du texte des cartes sur leur fond, composé au pire cas (fond blanc
// sous un éventuel fond translucide). Couleurs oklch converties en sRGB par un canvas.
const cardContrasts = (page) => page.evaluate(() => {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (s) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = s;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a / 255];
  };
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const over = ([r, g, b, a], [R, G, B]) => [r * a + R * (1 - a), g * a + G * (1 - a), b * a + B * (1 - a)];
  const out = [];
  for (const card of document.querySelectorAll('.news-entry')) {
    const bg = over(rgba(getComputedStyle(card).backgroundColor), [255, 255, 255]);
    for (const el of card.querySelectorAll('h2, time, p, li, strong, a')) {
      const fg = over(rgba(getComputedStyle(el).color), bg);
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      out.push({ sel: `${card.id} ${el.tagName}`, ratio: (a + 0.05) / (b + 0.05) });
    }
  }
  return out;
});

test('reflow 320/390/1440 px : aucun défilement horizontal, captures dans la largeur, contraste ≥ 4,5:1', { timeout: 120_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const shots = process.env.CCC_E2E_SHOTS;
  if (shots) mkdirSync(shots, { recursive: true });
  for (const width of [320, 390, 1440]) {
    const context = await env.browser.newContext({ viewport: { width, height: width > 1000 ? 900 : 844 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
    assert.equal(await page.locator('.news-entry').count(), DATA.entries.length, `${width}px : entrées absentes`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `${width}px : débordement horizontal de ${overflow}px`);
    const wide = await page.evaluate(() => [...document.querySelectorAll('.news-entry img')]
      .filter((i) => i.getBoundingClientRect().right > innerWidth + 0.5).length);
    assert.equal(wide, 0, `${width}px : capture plus large que l'écran`);
    await page.evaluate(() => document.querySelectorAll('.news-entry img').forEach((i) => { i.loading = 'eager'; }));
    await page.waitForFunction(() => [...document.querySelectorAll('.news-entry img')].every((i) => i.complete));
    const broken = await page.evaluate(() => [...document.querySelectorAll('.news-entry img')].filter((i) => !i.naturalWidth).map((i) => i.src));
    assert.deepEqual(broken, [], `${width}px : captures non chargées`);
    for (const { sel, ratio } of await cardContrasts(page)) assert.ok(ratio >= 4.5, `${width}px ${sel} : ${ratio.toFixed(2)}:1`);
    if (shots) await page.screenshot({ path: join(shots, `nouveautes-${width}.png`), fullPage: true });
    await context.close();
  }
});

// L'en-tête (sur-titre, titre, chapeau) est posé sur l'image de fond du site : mesuré
// au PIRE PIXEL sous les glyphes, pas sur la couleur de fond déclarée.
test('en-tête de la page ≥ 4,5:1 au pire pixel de l’image de fond (320 à 1920 px, défilé ou non)', { timeout: 180_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  // L24 : mesure partagée (tests/lib/e2e-dist.mjs) — 6 largeurs × 3 défilements, sélecteur obligatoire,
  // glyphes reconnus en haut de page, 4,5:1 au pire pixel.
  const failures = [];
  for (const width of LARGEURS_ENTETE) {
    const context = await contexteEntete(env.browser, width);
    try {
      const page = await context.newPage();
      failures.push(...await contrasteEntete(page, { base: env.base, route: '/nouveautes/', selectors: ENTETE_NOUVEAUTES, log: (m) => t.diagnostic(m) }));
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(failures, []);
});

// La barre du bureau comptait déjà 9 entrées et débordait de l'écran entre 768 et
// 830 px (mesure du 01-10) : avec « Nouveautés », elle doit tenir à toutes les largeurs,
// sinon c'est le menu du téléphone qui s'affiche.
test('barre de navigation : jamais coupée ni sur deux lignes, de 768 à 1440 px', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 768, height: 800 } });
  const page = await context.newPage();
  for (const width of [768, 900, 1024, 1100, 1180, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
    const r = await page.evaluate(() => {
      const list = document.querySelector('header nav ul');
      const burger = document.querySelector('header nav button[aria-controls="mobile-menu"]');
      const shown = (el) => !!el && getComputedStyle(el).display !== 'none';
      const links = list ? [...list.querySelectorAll(':scope > li > a, :scope > li > button')] : [];
      return {
        list: shown(list),
        burger: shown(burger),
        right: list ? list.getBoundingClientRect().right : 0,
        maxH: Math.max(0, ...links.map((a) => a.getBoundingClientRect().height)),
        hasNews: links.some((a) => a.getAttribute('href') === '/nouveautes'),
      };
    });
    assert.ok(r.list !== r.burger, `${width}px : barre et menu téléphone ${r.list ? 'tous deux affichés' : 'tous deux masqués'}`);
    if (r.list) {
      assert.ok(r.right <= width, `${width}px : barre coupée (bord droit ${r.right.toFixed(0)} px)`);
      assert.ok(r.maxH <= 40, `${width}px : un lien passe sur deux lignes (${r.maxH} px de haut)`);
      assert.ok(r.hasNews, `${width}px : « Nouveautés » absent de la barre`);
    }
  }
  await context.close();
});

test('téléphone 390 px : le menu propose « Nouveautés » et y mène', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  await page.click('button[aria-controls="mobile-menu"]');
  const link = page.locator('#mobile-menu a[href="/nouveautes"]');
  await link.scrollIntoViewIfNeeded();
  await Promise.all([page.waitForURL((u) => u.pathname.startsWith('/nouveautes')), link.click()]);
  assert.equal(await page.locator('.news-entry').count(), DATA.entries.length);
  await context.close();
});

test('bureau 1440 px, au clavier : Tab atteint « Nouveautés » dans la barre, Entrée y mène', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  let reached = false;
  for (let i = 0; i < 30 && !reached; i++) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(() => document.activeElement?.getAttribute('href') === '/nouveautes');
  }
  assert.ok(reached, 'lien Nouveautés hors de l’ordre de tabulation');
  await Promise.all([page.waitForURL((u) => u.pathname.startsWith('/nouveautes')), page.keyboard.press('Enter')]);
  await page.locator('.news-entry').first().waitFor();
  await context.close();
});

// ── Visionneuse ─────────────────────────────────────────────────────────────
const viewerOpen = (page) => page.evaluate(() => !!document.querySelector('dialog.news-viewer')?.open);

// L79 — `dialog.open` passe à faux dès la fermeture, mais la page rétablit son état
// (défilement rendu au corps, zone vidée, focus rendu à la capture) dans le gestionnaire
// de l'événement `close`, que le navigateur émet dans une tâche suivante. Sous charge,
// lire l'état juste après `open === false` tombait avant ce gestionnaire. On attend donc
// l'état rétabli lui-même (sans délai fixe) ; s'il ne vient pas, les assertions disent quoi.
async function waitViewerClosed(page) {
  await page
    .waitForFunction(() => {
      const d = document.querySelector('dialog.news-viewer');
      return !d.open && document.body.style.overflow === '' && !d.querySelector('.news-viewer-zone')?.childElementCount;
    }, null, { timeout: 5000 })
    .catch(() => {});
  return page.evaluate(() => {
    const d = document.querySelector('dialog.news-viewer');
    return { open: d.open, overflow: document.body.style.overflow, zoneChildren: d.querySelector('.news-viewer-zone')?.childElementCount ?? 0 };
  });
}

test('visionneuse : Entrée sur une capture l’ouvre (pas le PNG brut), Échap la ferme et rend le focus', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const first = page.locator('.news-capture').first();
  await first.focus();
  await page.keyboard.press('Enter');
  const opened = await page
    .waitForFunction(() => !!document.querySelector('dialog.news-viewer')?.open, null, { timeout: 5000 })
    .then(() => true, () => false);
  assert.ok(new URL(page.url()).pathname.startsWith('/nouveautes'), 'Entrée a ouvert le PNG brut');
  assert.ok(opened, 'visionneuse fermée après Entrée');
  const shown = await page.evaluate(() => {
    const img = document.querySelector('dialog.news-viewer img');
    const r = img.getBoundingClientRect();
    return { src: img.getAttribute('src'), alt: img.alt, w: r.width, h: r.height, bottom: r.bottom, right: r.right };
  });
  assert.equal(shown.src, `/nouveautes-data/${DATA.entries[0].captures[0]}`);
  assert.ok(shown.alt.length > 0, 'texte alternatif absent');
  // Au bureau, la capture entière tient à l'écran.
  assert.ok(shown.bottom <= 900 && shown.right <= 1440, `capture hors écran (${shown.right}×${shown.bottom})`);
  assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden', 'la page derrière défile encore');
  await page.keyboard.press('Escape');
  const closed = await waitViewerClosed(page);
  assert.equal(closed.open, false, 'Échap ne ferme pas');
  assert.equal(closed.overflow, '', 'la page derrière ne redéfile pas après la fermeture');
  assert.ok(await first.evaluate((el) => el === document.activeElement), 'focus non rendu à la capture');

  // Clic souris : visionneuse aussi ; bouton « Fermer » la referme.
  await page.locator('.news-capture img').first().click();
  assert.ok(await viewerOpen(page), 'visionneuse fermée après clic');
  await page.locator('dialog.news-viewer button', { hasText: 'Fermer' }).click();
  assert.ok(!(await viewerOpen(page)), 'Fermer ne ferme pas');
  await context.close();
});

// Leçon d'ol-companion L13 : au téléphone, une capture de bureau réduite à la largeur de
// l'écran est illisible. Sous 640 px, elle s'affiche à sa largeur naturelle (au plus deux
// largeurs d'écran) dans une zone focalisable qui défile ; « Fermer » reste hors zone.
test('visionneuse au téléphone (390 px) : capture large à sa largeur naturelle dans une zone qui défile', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const target = DATA.entries.flatMap((e) => e.captures).find((c) => {
    const buf = readFileSync(new URL(`../public/nouveautes-data/${c}`, import.meta.url));
    return buf.readUInt32BE(16) > 390;
  });
  assert.ok(target, 'aucune capture plus large que 390 px à tester');
  const natural = readFileSync(new URL(`../public/nouveautes-data/${target}`, import.meta.url)).readUInt32BE(16);
  const link = page.locator(`.news-capture[href="/nouveautes-data/${target}"]`);
  await link.scrollIntoViewIfNeeded();
  await link.click();
  assert.ok(await viewerOpen(page));
  await page.waitForFunction(() => document.querySelector('dialog.news-viewer img').complete);
  const r = await page.evaluate(() => {
    const d = document.querySelector('dialog.news-viewer');
    const zone = d.querySelector('.news-viewer-zone');
    const close = [...d.querySelectorAll('button')].find((b) => b.textContent.includes('Fermer'));
    const c = close.getBoundingClientRect();
    return {
      imgW: d.querySelector('img').getBoundingClientRect().width,
      scrollW: zone.scrollWidth, clientW: zone.clientWidth,
      tabindex: zone.getAttribute('tabindex'), label: zone.getAttribute('aria-label'), role: zone.getAttribute('role'),
      closeInZone: zone.contains(close),
      closeVisible: c.top >= 0 && c.bottom <= innerHeight && c.left >= 0 && c.right <= innerWidth,
      pageOverflow: document.documentElement.scrollWidth - innerWidth,
    };
  });
  assert.ok(Math.abs(r.imgW - Math.min(natural, 780)) <= 1, `largeur ${r.imgW} au lieu de ${Math.min(natural, 780)}`);
  assert.ok(r.scrollW > r.clientW, 'la zone ne défile pas');
  assert.equal(r.tabindex, '0');
  assert.equal(r.role, 'region');
  assert.match(r.label, /faire défiler/);
  assert.ok(!r.closeInZone, '« Fermer » défile avec la capture');
  assert.ok(r.closeVisible, '« Fermer » hors de l’écran');
  assert.ok(r.pageOverflow <= 0, 'la page elle-même déborde');
  await page.keyboard.press('Escape');
  await context.close();
});

// Le site navigue par transitions Astro (ClientRouter) : le script de la visionneuse
// doit fonctionner aussi quand on arrive sur la page par un lien interne.
test('visionneuse après une navigation interne (transition Astro) depuis /about', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  await Promise.all([page.waitForURL((u) => u.pathname.startsWith('/nouveautes')), page.locator('header a[href="/nouveautes"]').click()]);
  await page.locator('.news-capture img').first().click();
  assert.ok(await viewerOpen(page), 'visionneuse fermée après navigation interne');
  await context.close();
});

// Avant leur chargement, les captures occupent déjà leur place (pas de saut de mise en page).
test('320 px, captures pas encore chargées : la place est réservée aux bonnes proportions', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 320, height: 700 } });
  const page = await context.newPage();
  await page.route('**/nouveautes-data/captures/**', (route) => route.abort());
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'domcontentloaded' });
  const boxes = await page.evaluate(() => [...document.querySelectorAll('.news-capture img')].map((i) => {
    const r = i.getBoundingClientRect();
    return { src: i.getAttribute('src'), w: r.width, h: r.height, ratio: +i.getAttribute('width') / +i.getAttribute('height') };
  }));
  assert.ok(boxes.length > 0);
  for (const b of boxes) {
    assert.ok(b.w > 50, `${b.src} : largeur ${b.w}px`);
    assert.ok(Math.abs(b.w / b.h - b.ratio) < 0.05 * b.ratio, `${b.src} : ${b.w}×${b.h} au lieu du ratio ${b.ratio.toFixed(2)}`);
  }
  await context.close();
});

// ── Lien permanent par entrée : bouton « Copier le lien » (repris d'evatosorus L27) ──
test('chaque entrée a un bouton « Copier le lien » près de la date ; le titre est du texte, pas un lien', () => {
  const page = html();
  for (const e of DATA.entries) {
    const start = page.indexOf(`id="${e.slug}"`);
    const block = page.slice(start, page.indexOf('</article>', start));
    assert.match(block, new RegExp(`<button type="button" class="news-copy" data-slug="${e.slug}"`), e.slug);
    assert.ok(block.indexOf('<time') < block.indexOf('news-copy') && block.indexOf('news-copy') < block.indexOf('<h2'), `${e.slug} : bouton hors de la ligne de date`);
    assert.doesNotMatch(block.slice(block.indexOf('<h2'), block.indexOf('</h2>')), /<a /, `${e.slug} : titre cliquable`);
  }
});

const copyGeometry = (page, slug) => page.evaluate((s) => {
  const b = document.querySelector(`button.news-copy[data-slug="${s}"]`).getBoundingClientRect();
  return { w: b.width, h: b.height, x: b.x, scrollY, href: location.href };
}, slug);

test('« Copier le lien » : copie l’adresse de l’entrée, retour dans le libellé sans décalage, ni défilement ni changement d’adresse', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const e = DATA.entries.at(-1);
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: env.base });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const btn = page.locator(`button.news-copy[data-slug="${e.slug}"]`);
  await btn.scrollIntoViewIfNeeded();
  const before = await copyGeometry(page, e.slug);
  assert.ok(before.h >= 24 && before.w >= 24, `cible ${before.w}×${before.h} < 24 px`);
  await btn.click();
  await btn.locator('.news-copy-label[data-for="ok"]:not(.is-hidden)').waitFor();
  const after = await copyGeometry(page, e.slug);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${env.base}/nouveautes/#${e.slug}`);
  assert.equal(after.w, before.w, 'le bouton change de largeur');
  assert.equal(after.x, before.x, 'le bouton bouge');
  assert.equal(after.scrollY, before.scrollY, 'la page a défilé');
  assert.equal(after.href, before.href, 'l’adresse a changé');
  assert.equal(await page.locator('#news-copy-status').textContent(), 'Lien copié dans le presse-papiers');
  assert.ok(await page.locator(`[id="${e.slug}"] .news-link-fallback`).isHidden());
  await context.close();
});

test('« Copier le lien » refusé par le navigateur : « Copie impossible » et l’adresse affichée sous le titre, adresse de la page inchangée', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const e = DATA.entries[0];
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('refusé')) } });
  });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const before = await copyGeometry(page, e.slug);
  assert.ok(before.h >= 44 && before.w >= 44, `cible tactile ${before.w}×${before.h} < 44 px`);
  await page.locator(`button.news-copy[data-slug="${e.slug}"]`).tap();
  const fallback = page.locator(`[id="${e.slug}"] .news-link-fallback`);
  await fallback.waitFor();
  assert.equal(await fallback.locator('.news-link-url').textContent(), `${env.base}/nouveautes/#${e.slug}`);
  assert.ok(await page.locator(`button.news-copy[data-slug="${e.slug}"] .news-copy-label[data-for="ko"]:not(.is-hidden)`).count() === 1);
  const after = await copyGeometry(page, e.slug);
  assert.equal(after.w, before.w, 'le bouton change de largeur');
  assert.equal(after.href, before.href, 'l’adresse a changé');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `débordement de ${overflow} px avec l’adresse affichée`);
  await context.close();
});

test('320 px : la date ne se coupe pas en son milieu', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 320, height: 700 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const lines = await page.evaluate(() => [...document.querySelectorAll('.news-entry time')].map((t) => new Set([...t.getClientRects()].map((r) => Math.round(r.top))).size));
  assert.ok(lines.every((n) => n === 1), `date sur plusieurs lignes : ${lines}`);
  await context.close();
});

test('ouvrir /nouveautes/#<slug> au téléphone amène l’entrée sous la barre fixe et la signale', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const slug = DATA.entries.at(-1).slug;
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/#${slug}`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  const r = await page.evaluate((s) => {
    const el = document.getElementById(s);
    const header = document.querySelector('header').getBoundingClientRect();
    return { top: el.getBoundingClientRect().top, headerBottom: header.bottom, target: el.classList.contains('is-target'), focused: document.activeElement === el };
  }, slug);
  assert.ok(r.top >= r.headerBottom && r.top <= r.headerBottom + 60, `entrée à ${r.top}px (barre jusqu'à ${r.headerBottom}px)`);
  assert.ok(r.target, 'entrée visée non signalée');
  assert.ok(r.focused, 'focus pas sur l’entrée visée');
  await context.close();
});

test('lien vers /nouveautes/#<slug> suivi par le routeur (depuis une autre page, puis sur la même page) : entrée signalée et focalisée', { timeout: 60_000 }, async (t) => {
  if (DATA.entries.length < 2) { t.skip('il faut au moins deux nouveautés'); return; }
  const env = await setupBrowser(t);
  if (!env) return;
  const [first, last] = [DATA.entries[0].slug, DATA.entries.at(-1).slug];
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const plant = (slug) => page.evaluate((s) => {
    const a = document.createElement('a');
    a.href = `/nouveautes/#${s}`;
    a.id = 'lien-plante';
    a.textContent = 'aller';
    Object.assign(a.style, { position: 'fixed', top: '80px', left: '10px', zIndex: 99 });
    document.querySelector('main').append(a);
  }, slug);
  const state = (slug) => page.evaluate((s) => ({ target: document.getElementById(s)?.classList.contains('is-target'), focused: document.activeElement?.id === s }), slug);
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  await plant(last);
  await page.click('#lien-plante');
  await page.waitForFunction((s) => document.activeElement?.id === s && document.getElementById(s).classList.contains('is-target'), last, { timeout: 5000 });
  assert.deepEqual(await state(last), { target: true, focused: true }, 'depuis /about');
  await plant(first);
  await page.click('#lien-plante');
  await page.waitForFunction((s) => document.activeElement?.id === s && document.getElementById(s).classList.contains('is-target'), first, { timeout: 5000 });
  assert.deepEqual(await state(first), { target: true, focused: true }, 'même page');
  assert.equal((await state(last)).target, false, 'l’ancienne cible reste signalée');
  await context.close();
});

// ── Pastille « nouveau » et séparateur « Déjà vu » (repris d'AetherWX) ───────
const SEEN_KEY = 'ccc.news.seen-v1';
const OLD_VISIT = { date: '2026-01-01', slugs: [], at: '2026-01-01T10:00:00.000Z' };

test('pastille : premier visiteur sans pastille ; après une visite ancienne, nombre d’entrées non vues au bureau et au téléphone, éteinte après la visite de /nouveautes', { timeout: 90_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const n = DATA.entries.length;
  const sr = n === 1 ? '1 nouveauté non vue' : `${n} nouveautés non vues`;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  assert.equal(await page.locator('header .news-badge').count(), 0, 'pastille pour un premier visiteur');

  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [SEEN_KEY, OLD_VISIT]);
  await page.reload({ waitUntil: 'load' });
  const link = page.locator('header ul a[href="/nouveautes"]');
  await link.locator('.news-badge').waitFor();
  assert.equal((await link.locator('.news-badge').textContent()).trim(), badgeLabel(n)); // « 9+ » au-delà de neuf
  assert.match(await link.textContent(), new RegExp(sr), 'texte pour lecteur d’écran absent');
  // La pastille ne casse pas la barre (une ligne, dans l'écran) à 1280 px.
  await page.setViewportSize({ width: 1280, height: 800 });
  const geo = await link.evaluate((a) => ({ h: a.getBoundingClientRect().height, right: a.closest('ul').getBoundingClientRect().right }));
  assert.ok(geo.h <= 40 && geo.right <= 1280, `barre cassée par la pastille (${JSON.stringify(geo)})`);

  // Téléphone : le bouton du menu l'annonce, le lien du menu porte la pastille.
  await page.setViewportSize({ width: 390, height: 844 });
  const burger = page.locator('button[aria-controls="mobile-menu"]');
  assert.match(await burger.getAttribute('aria-label'), new RegExp(sr));
  assert.equal(await burger.locator('.news-badge').count(), 1, 'pastille absente du bouton du menu');
  await burger.click();
  await page.locator('#mobile-menu a[href="/nouveautes"] .news-badge').waitFor();

  // Visite de la page (navigation interne) : la pastille de la barre persistée s'éteint.
  await Promise.all([page.waitForURL((u) => u.pathname.startsWith('/nouveautes')), page.locator('#mobile-menu a[href="/nouveautes"]').click()]);
  await page.waitForFunction(() => !document.querySelector('header .news-badge'));
  const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SEEN_KEY);
  assert.equal(stored.date, DATA.entries.map((e) => e.date).sort().at(-1));
  await page.reload({ waitUntil: 'load' });
  await page.waitForTimeout(200);
  assert.equal(await page.locator('header .news-badge').count(), 0, 'pastille revenue après rechargement');
  await context.close();
});

test('page : « N nouveautés depuis ta dernière visite », marque « Nouveau » ; premier visiteur sans marque', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.news-new').count(), 0);
  assert.equal((await page.locator('.news-since').textContent()).trim(), '');
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [SEEN_KEY, OLD_VISIT]);
  await page.reload({ waitUntil: 'load' });
  await page.locator('.news-new').first().waitFor();
  assert.equal(await page.locator('.news-new').count(), DATA.entries.length);
  const n = DATA.entries.length;
  assert.equal((await page.locator('.news-since').textContent()).trim(), n === 1 ? '1 nouveauté depuis ta dernière visite' : `${n} nouveautés depuis ta dernière visite`);
  assert.equal(await page.locator('.news-since').getAttribute('role'), 'status');
  assert.equal(await page.locator('.news-seen-sep').count(), 0, 'séparateur sans entrée déjà vue');
  await context.close();
});

test('séparateur « Déjà vu lors de ta visite du … » avant la première entrée déjà vue', { timeout: 60_000 }, async (t) => {
  if (DATA.entries.length < 2) { t.skip('il faut au moins deux nouveautés'); return; }
  const env = await setupBrowser(t);
  if (!env) return;
  // Visite qui a vu toutes les entrées sauf la plus récente.
  const date = DATA.entries[1].date;
  const visit = { date, slugs: DATA.entries.slice(1).filter((e) => e.date === date).map((e) => e.slug), at: '2026-10-01T08:30:00.000Z' };
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Europe/Paris' });
  const page = await context.newPage();
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  await page.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [SEEN_KEY, visit]);
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const sep = page.locator('.news-seen-sep');
  await sep.waitFor();
  assert.equal(await sep.count(), 1);
  assert.equal((await sep.textContent()).trim().replaceAll('\u00a0', ' '), 'Déjà vu lors de ta visite du 1er octobre 2026 à 10 h 30');
  const next = await sep.evaluate((li) => li.nextElementSibling.querySelector('article').id);
  assert.equal(next, DATA.entries[1].slug);
  assert.equal(await page.locator('.news-new').count(), 1);
  await context.close();
});

// Revue UX L13 : de 1280 à 1440 px, la barre allait à la ligne (« Atelier IA », « Case
// studies », « À propos », le logo) : 1101 px requis pour 1088 disponibles. Polices web
// chargées, lignes comptées sur chaque NŒUD TEXTE (la hauteur du lien ne le voit pas).
test('barre du bureau (1280/1366/1440 px) : chaque libellé et le logo sur une ligne, rien ne déborde, ≥ 24 px entre logo et 1er lien', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  for (const width of [1280, 1366, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => {
      const nav = document.querySelector('header nav');
      const logo = nav.querySelector(':scope > a');
      const ul = nav.querySelector('ul');
      const multi = [];
      for (const root of [logo, ...ul.querySelectorAll(':scope > li > a, :scope > li > button')]) {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (!n.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(n);
          const tops = new Set([...range.getClientRects()].map((x) => Math.round(x.top)));
          if (tops.size > 1) multi.push(n.textContent.trim());
        }
      }
      const cs = getComputedStyle(nav);
      const contentRight = nav.getBoundingClientRect().right - parseFloat(cs.paddingRight);
      return {
        multi,
        gap: ul.getBoundingClientRect().left - logo.getBoundingClientRect().right,
        overflow: ul.scrollWidth - ul.clientWidth,
        right: ul.getBoundingClientRect().right,
        contentRight,
      };
    });
    t.diagnostic(`${width}px : écart logo→liens ${r.gap.toFixed(1)} px, bord droit ${r.right.toFixed(0)}/${r.contentRight.toFixed(0)}`);
    assert.deepEqual(r.multi, [], `${width}px : sur deux lignes`);
    assert.ok(r.gap >= 24, `${width}px : ${r.gap.toFixed(1)} px entre le logo et le premier lien`);
    assert.ok(r.overflow <= 0 && r.right <= r.contentRight + 0.5, `${width}px : la barre déborde`);
  }
  await context.close();
});

// Revue UX L13 : au bureau, une capture haute de téléphone (390×1290) tenait à l'écran
// en 241 px de large (62 %), illisible. Sous ~80 % de sa largeur naturelle, elle
// s'affiche à sa largeur naturelle et la zone défile verticalement ; « Fermer » hors zone.
test('visionneuse au bureau (1440×900) : capture haute à sa largeur naturelle, défilement vertical', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const size = (c) => { const b = readFileSync(new URL(`../public/nouveautes-data/${c}`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const all = DATA.entries.flatMap((e) => e.captures);
  // Échelle « tout à l'écran » : (1440 - 48) × (900 - 104) px disponibles.
  const fit = (c) => { const [w, h] = size(c); return Math.min(1, 1390 / w, 796 / h); };
  // « Haute » : réduite par sa HAUTEUR (une capture large, réduite par sa largeur, tient à l'écran sans défiler — L4).
  const tall = all.find((c) => { const [w, h] = size(c); return fit(c) < 0.8 && 796 / h <= 1390 / w; });
  const small = all.find((c) => fit(c) >= 0.8);
  assert.ok(tall, 'aucune capture haute à tester');
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const measure = async (c) => {
    const link = page.locator(`.news-capture[href="/nouveautes-data/${c}"]`);
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await page.waitForFunction(() => document.querySelector('dialog.news-viewer img').complete);
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.news-viewer');
      const zone = d.querySelector('.news-viewer-zone');
      const close = d.querySelector('[data-close]');
      const z = zone.getBoundingClientRect();
      const b = close.getBoundingClientRect();
      return {
        imgW: d.querySelector('img').getBoundingClientRect().width,
        scrolls: zone.scrollHeight > zone.clientHeight + 1,
        zoneBottom: z.bottom,
        closeInZone: zone.contains(close),
        closeVisible: b.top >= 0 && b.bottom <= innerHeight,
      };
    });
    await page.keyboard.press('Escape');
    // Attendre l'état rétabli : sinon le `close` encore en file vide la zone de la capture suivante.
    const closed = await waitViewerClosed(page);
    assert.deepEqual(closed, { open: false, overflow: '', zoneChildren: 0 }, `${c} : état non rétabli après Échap`);
    return r;
  };
  const r = await measure(tall);
  t.diagnostic(`${tall} : ${r.imgW.toFixed(0)} px de large`);
  assert.ok(Math.abs(r.imgW - size(tall)[0]) <= 1, `${tall} : ${r.imgW} px au lieu de ${size(tall)[0]}`);
  assert.ok(r.scrolls, 'la zone ne défile pas verticalement');
  assert.ok(r.zoneBottom <= 900, 'la zone sort de l’écran');
  assert.ok(!r.closeInZone && r.closeVisible, '« Fermer » doit rester visible, hors zone');
  if (small) {
    const s = await measure(small);
    assert.ok(!s.scrolls, `${small} : tient à l'écran, ne doit pas défiler`);
  }
  await context.close();
});

// Revue d'evatosorus L27 : la mémoire de base est posée à la première page vue du site
// (n'importe laquelle) ; une entrée publiée ensuite lève la pastille sans visite de
// /nouveautes, et le séparateur dit « première visite », pas « vu ».
test('mémoire de base : première page vue sans pastille ; une entrée parue ensuite lève la pastille ; séparateur « Déjà en ligne lors de ta première visite »', { timeout: 60_000 }, async (t) => {
  if (DATA.entries.length < 2) { t.skip('il faut au moins deux nouveautés'); return; }
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'Europe/Paris' });
  const page = await context.newPage();
  await page.goto(`${env.base}/case-studies/`, { waitUntil: 'load' });
  await page.waitForFunction((k) => !!localStorage.getItem(k), SEEN_KEY);
  const base = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SEEN_KEY);
  assert.equal(base.baseline, true);
  assert.deepEqual(base.slugs, DATA.entries.map((e) => e.slug).sort());
  assert.equal(await page.locator('header .news-badge').count(), 0, 'pastille dès la première visite');
  // Simule une entrée publiée après la première visite : la plus récente n'était pas en ligne.
  await page.evaluate(([k, s]) => {
    const v = JSON.parse(localStorage.getItem(k));
    v.slugs = v.slugs.filter((x) => x !== s);
    v.at = '2026-10-01T08:30:00.000Z';
    localStorage.setItem(k, JSON.stringify(v));
  }, [SEEN_KEY, DATA.entries[0].slug]);
  await page.reload({ waitUntil: 'load' });
  await page.locator('header ul a[href="/nouveautes"] .news-badge').waitFor();
  assert.equal((await page.locator('header ul a[href="/nouveautes"] .news-badge').textContent()).trim(), '1');
  await page.goto(`${env.base}/nouveautes/`, { waitUntil: 'load' });
  const sep = page.locator('.news-seen-sep');
  await sep.waitFor();
  assert.equal((await sep.textContent()).trim().replaceAll(' ', ' '), 'Déjà en ligne lors de ta première visite, le 1er octobre 2026 à 10 h 30');
  assert.equal((await page.locator('.news-since').textContent()).trim(), '1 nouveauté depuis ta première visite du site');
  const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SEEN_KEY);
  assert.equal(stored.baseline, undefined, 'la visite de /nouveautes remplace la mémoire de base');
  await context.close();
});

test('mémoire d’un visiteur de L13 (format initial) : relue sans perte, jamais écrasée par la mémoire de base', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const context = await env.browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const latest = DATA.entries.map((e) => e.date).sort().at(-1);
  const old = { date: latest, slugs: DATA.entries.filter((e) => e.date === latest).map((e) => e.slug), at: '2026-10-01T21:00:00.000Z' };
  await page.addInitScript(([k, v]) => { if (!sessionStorage.getItem('planted')) { localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('planted', '1'); } }, [SEEN_KEY, old]);
  await page.goto(`${env.base}/about/`, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), SEEN_KEY), old, 'mémoire de L13 réécrite');
  assert.equal(await page.locator('header .news-badge').count(), 0);
  await context.close();
});

// ── L31 : le alt écrit de l'entrée, pas un alt générique tiré du titre ─────
test('L31 : chaque capture porte le alt écrit de l’entrée (image et aria-label du lien)', () => {
  const page = html();
  let vérifiées = 0;
  for (const e of DATA.entries) {
    const start = page.indexOf(`id="${e.slug}"`);
    // L92 : insécables devant « : ; ? ! » (src/lib/ponctuation-haute.mjs), attributs compris. L132 : le bon
    // insécable est exigé — U+00A0 devant « : », U+202F devant « ; ? ! » —, écrit ici d'après la règle typographique
    // et non par le module : une espace ordinaire ou le mauvais insécable fait échouer le test.
    const block = page.slice(start, page.indexOf('</article>', start));
    e.captures.forEach((c, i) => {
      const alt = e.alts?.[i];
      if (!alt) return;
      // L87 : la page lie le jour à son mois (src/lib/jour-mois.mjs), attributs compris.
      const attendu = lierJourMois(alt).replace(/[ \u00a0\u202f](?=:)/g, '\u00a0').replace(/[ \u00a0\u202f](?=[;?!])/g, '\u202f');
      const esc = attendu.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const ok = (s) => block.includes(s) || block.includes(s.replace(/&#39;/g, "'"));
      assert.ok(ok(`alt="${esc}"`), `${e.slug} : alt de la capture ${i + 1} non repris`);
      assert.ok(ok(`aria-label="${esc} (agrandir)"`), `${e.slug} : aria-label de la capture ${i + 1} non repris`);
      vérifiées++;
    });
  }
  assert.ok(vérifiées > 0, 'aucune capture avec alt écrit à vérifier');
});
