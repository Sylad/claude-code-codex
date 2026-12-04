// L126 — cartes Tools tested de /case-studies/ (constats de la revue UX de L122, Nielsen 6, 7 et 8), sur le site
// CONSTRUIT (`npx astro build` avant ; tests navigateur en « skip » sans playwright-core ni Chromium) :
// 1. une ancre stable par carte (`#outil-<id>`) : le lien d'une Nouveauté vers un outil mène à SA carte, en haut
//    de la fenêtre et sous l'en-tête fixe, au lieu de la section « Tools tested » 5 900 px plus haut ;
// 2. un badge de verdict par carte, lisible sans la couleur (libellé + glyphe + bord), texte ≥ 4,5:1, bord ≥ 3:1 ;
// 3. ★ et dernier push sur la carte quand la donnée existe, datés du jour du banc s'il suit le relevé commun.
// Contrôles joués à 320, 390, 600, 840 et 1280 px de large, texte à 100 et 200 %.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, setupBrowser, pageReady, worstPixelContrast } from './lib/e2e-dist.mjs';
import { testedTools } from '../src/data/tools-tested.ts';
import { VERDICT_BADGES } from '../src/data/tools-tested-types.ts';
import { contraste } from './lib/contraste.mjs';

const lire = (p) => readFileSync(join(DIST, p), 'utf8');
const texte = (h) => h.split('<').map((m) => m.slice(m.indexOf('>') + 1)).join(' ').replaceAll('&nbsp;', ' ').split(/\s/).filter(Boolean).join(' ');
// Cartes d'outils : chaque <article id="outil-…">, jusqu'à sa balise fermante.
const cartes = (html) => html.split('<article').slice(1).map((bout) => {
  const ouvrante = bout.slice(0, bout.indexOf('>'));
  const id = ouvrante.match(/\bid="outil-([\w-]+)"/)?.[1];
  return id && { id, html: `<article${bout.slice(0, bout.indexOf('</article>'))}` };
}).filter(Boolean);

// Les outils cités en gras dans les Nouveautés du 02-12 (L122), chacun avec l'ancre de sa carte.
const CITES = {
  '2026-12-02-quatre-outils-de-vercel-labs-rejoignent-les-outils-testes':
    ['vercel-skills', 'vercel-ui', 'vercel-agent-desktop', 'vercel-native'],
  '2026-12-02-quatre-outils-testes-de-plus-egm-ponytail-claude-code-setup-et-harness':
    ['elephant-goldfish-model', 'ponytail', 'claude-code-setup', 'revfactory-harness'],
};

for (const page of ['case-studies/index.html', 'en/case-studies/index.html']) {
  test(`L126 — ${page} : une carte par outil, chacune avec son ancre outil-<id>, unique`, () => {
    const ids = cartes(lire(page)).map((c) => c.id);
    assert.deepEqual([...ids].sort(), testedTools.map((t) => t.id).sort());
    assert.equal(new Set(ids).size, ids.length);
    const tous = [...lire(page).matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    for (const id of ids) assert.equal(tous.filter((x) => x === `outil-${id}`).length, 1, `id outil-${id} en double`);
  });
}

// Le libellé d'un lien vers une carte nomme SON outil : le nom de la fiche, ou son début avant une parenthèse
// (« skills » pour « skills (npx skills) »).
const nommeOutil = (libelle, t) => libelle === t.name || t.name.startsWith(`${libelle} (`);
const LIEN_CARTE = /<a[^>]*href="\/case-studies\/#outil-([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;

test('L126 — chaque lien de Nouveauté vers une carte d’outil mène à la carte de l’outil qu’il nomme', () => {
  const ids = new Set(cartes(lire('case-studies/index.html')).map((c) => c.id));
  const json = JSON.parse(readFileSync(new URL('../public/nouveautes-data/nouveautes.json', import.meta.url), 'utf8'));
  const sources = [
    ...json.entries.map((e) => [e.slug, e.html]),
    ...['nouveautes/index.html', 'en/nouveautes/index.html'].map((p) => [p, lire(p)]),
  ];
  let n = 0;
  for (const [ou, html] of sources) {
    for (const [, id, corps] of html.matchAll(LIEN_CARTE)) {
      n += 1;
      assert.ok(ids.has(id), `${ou} : #outil-${id}, aucune carte`);
      const t = testedTools.find((x) => x.id === id);
      const libelle = texte(corps);
      assert.ok(nommeOutil(libelle, t), `${ou} : « ${libelle} » mène à la carte de ${t.name} (#outil-${id})`);
    }
  }
  assert.ok(n >= 8, `${n} liens vers une carte`);
});

test('L126 — le contrôle libellé ↔ ancre rougit sur un lien qui mène à la carte d’un autre outil', () => {
  const t = (id) => testedTools.find((x) => x.id === id);
  assert.ok(nommeOutil('skills', t('vercel-skills')));
  assert.ok(nommeOutil('harness', t('revfactory-harness')));
  assert.ok(!nommeOutil('UI SDK', t('vercel-skills')));
  assert.ok(!nommeOutil('Ponytail', t('elephant-goldfish-model')));
});

for (const [slug, outils] of Object.entries(CITES)) {
  test(`L126 — Nouveauté ${slug} : chaque outil cité mène à sa carte`, () => {
    const e = JSON.parse(readFileSync(new URL('../public/nouveautes-data/nouveautes.json', import.meta.url), 'utf8'))
      .entries.find((x) => x.slug === slug);
    for (const id of outils) assert.match(e.html, new RegExp(`<strong><a href="/case-studies/#outil-${id}">`), id);
  });
}

test('L126 — chaque carte porte un seul badge de verdict, celui de la fiche, avec son libellé lisible', () => {
  const liste = cartes(lire('case-studies/index.html'));
  assert.equal(liste.length, testedTools.length, 'cartes sans ancre : rien à contrôler');
  for (const { id, html } of liste) {
    const t = testedTools.find((x) => x.id === id);
    const badges = [...html.matchAll(/<p[^>]*data-verdict="([^"]+)"[^>]*>([\s\S]*?)<\/p>/g)];
    assert.equal(badges.length, 1, `${id} : ${badges.length} badges`);
    // Ordre de lecture (WCAG 1.3.2) : le nom de l'outil, puis son verdict.
    assert.ok(html.indexOf('<h4') >= 0 && html.indexOf('<h4') < html.indexOf('data-verdict'), `${id} : badge lu avant le nom`);
    const [, v, corps] = badges[0];
    const b = VERDICT_BADGES[t.verdict ?? 'aucun'];
    assert.equal(v, t.verdict ?? 'aucun', id);
    assert.equal(texte(corps), `Verdict : ${b.glyphe} ${b.label}`, id);
    assert.match(corps, new RegExp(`<span aria-hidden="true">${b.glyphe}</span>`), `${id} : glyphe lu par un lecteur d’écran`);
  }
});

test('L126 — ★ et dernier push sur chaque carte quand la donnée existe, rien sinon', () => {
  const liste = cartes(lire('case-studies/index.html'));
  assert.equal(liste.length, testedTools.length, 'cartes sans ancre : rien à contrôler');
  for (const { id, html } of liste) {
    const t = testedTools.find((x) => x.id === id);
    const r = t.releveBanc ?? { stars: t.stars, lastPush: t.lastPush };
    const ligne = html.match(/<p[^>]*data-releve[^>]*>([\s\S]*?)<\/p>/)?.[1];
    if (!r.stars && !r.lastPush) {
      assert.equal(ligne, undefined, `${id} : relevé affiché sans donnée`);
      assert.doesNotMatch(html, /★/, id);
      continue;
    }
    assert.ok(ligne, `${id} : ★ et push absents`);
    const s = texte(ligne);
    // Étoiles au format du texte de la page (français, aussi sous /en/ : page non traduite) : « ★ 41,8 k étoiles ».
    const depot = t.releveBanc?.depot ? `dépôt ${t.releveBanc.depot} : ` : '';
    if (r.stars) assert.match(s, new RegExp(`^${depot}★ \\d+(?:,\\d)?(?: k)? étoiles`), `${id} : ${s}`);
    assert.doesNotMatch(s, /\d\.\dk/, `${id} : étoiles au format anglais`);
    if (r.lastPush) assert.match(s, /dernier push le \d{1,2}(?:er)? \S+ \d{4}/, `${id} : ${s}`);
    if (t.releveBanc) assert.match(s, /\(relevé le \d{1,2}(?:er)? \S+ \d{4}\)$/, `${id} : relevé du banc non daté`);
    else assert.doesNotMatch(s, /relevé le/, id);
  }
});

const LARGEURS = [320, 390, 600, 840, 1280];
const TAILLES = ['100%', '200%'];

async function ouvrir(env, width, taille, route) {
  const context = await env.browser.newContext({ viewport: { width, height: 800 } });
  const page = await context.newPage();
  await page.addInitScript((t) => {
    document.addEventListener('DOMContentLoaded', () => {
      const s = document.createElement('style');
      s.textContent = `html{font-size:${t} !important}`;
      document.head.append(s);
    });
  }, taille);
  await page.goto(`${env.base}${route}`, { waitUntil: 'load' });
  await pageReady(page);
  return { context, page };
}

// Clique dans /nouveautes/ le lien vers la carte `id` ; renvoie les écarts mesurés sur /case-studies/.
async function suivreLien(env, width, taille, id) {
  const { context, page } = await ouvrir(env, width, taille, '/nouveautes/');
  const lien = page.locator(`main a[href="/case-studies/#outil-${id}"]`).first();
  await lien.scrollIntoViewIfNeeded();
  await Promise.all([page.waitForURL((u) => u.pathname === '/case-studies/'), lien.click()]);
  await pageReady(page);
  const m = await page.evaluate((id) => {
    const carte = document.getElementById(`outil-${id}`);
    const r = carte.getBoundingClientRect();
    const badge = carte.querySelector('[data-verdict]').getBoundingClientRect();
    return {
      hash: location.hash, cible: carte.matches(':target'), top: r.top,
      entete: document.querySelector('header').getBoundingClientRect().bottom,
      haut: innerHeight, defile: document.documentElement.scrollWidth - innerWidth,
      badge: Math.min(badge.left - r.left, r.right - badge.right),
    };
  }, id);
  await context.close();
  const ou = `${width} px, texte ${taille}, ${id}`;
  return [
    (m.hash !== `#outil-${id}` || !m.cible) && `${ou} : ancre non atteinte (${m.hash})`,
    m.top < m.entete - 0.5 && `${ou} : carte sous l’en-tête (${Math.round(m.top)} < ${Math.round(m.entete)})`,
    m.top > m.haut / 2 && `${ou} : carte à ${Math.round(m.top)} px, loin du haut`,
    m.defile > 0 && `${ou} : défilement horizontal de ${m.defile} px`,
    m.badge < 0 && `${ou} : badge hors de la carte`,
  ].filter(Boolean);
}

test('L126 — un clic sur le lien d’une Nouveauté amène la carte de l’outil en haut de la fenêtre, sous l’en-tête (320 à 1280 px, texte 100 et 200 %)', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const ecarts = [];
  for (const width of LARGEURS) {
    for (const taille of TAILLES) {
      for (const id of ['vercel-skills', 'revfactory-harness']) ecarts.push(...await suivreLien(env, width, taille, id));
    }
  }
  assert.deepEqual(ecarts, []);
});

// Badge du verdict `v` sur la page ouverte : dans sa carte ; texte ≥ 4,5:1 et bord ≥ 3:1 si `contrastes`.
async function controlerBadge(page, v, ou, contrastes) {
  const badge = page.locator(`article [data-verdict="${v}"]`).first();
  if (!(await badge.count())) return [`${ou} : aucune carte`];
  const ecarts = [];
  const dedans = await badge.evaluate((b) => {
    const r = b.getBoundingClientRect();
    const c = b.closest('article').getBoundingClientRect();
    return r.left >= c.left && r.right <= c.right && b.scrollWidth <= b.clientWidth + 1;
  });
  if (!dedans) ecarts.push(`${ou} : badge qui déborde`);
  if (!contrastes) return ecarts;
  const { worst, glyphs } = await worstPixelContrast(page, `article [data-verdict="${v}"] span:last-child`);
  if (!glyphs || worst < 4.5) ecarts.push(`${ou} : texte à ${worst.toFixed(2)}:1 (${glyphs} pixels)`);
  const [bord, fond] = await badge.evaluate((b) => {
    const rgb = (c) => {
      const x = document.createElement('canvas').getContext('2d');
      x.fillStyle = c;
      x.fillRect(0, 0, 1, 1);
      return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const s = getComputedStyle(b);
    return [rgb(s.borderTopColor), rgb(s.backgroundColor)];
  });
  const r = contraste(bord, fond);
  if (r < 3) ecarts.push(`${ou} : bord à ${r.toFixed(2)}:1`);
  return ecarts;
}

test('L126 — badges de chaque verdict : texte ≥ 4,5:1 (pire pixel), bord ≥ 3:1 sur le fond du badge, dans la carte à toutes les largeurs', { timeout: 600_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const ecarts = [];
  for (const width of LARGEURS) {
    for (const taille of TAILLES) {
      const { context, page } = await ouvrir(env, width, taille, '/case-studies/');
      // Contraste à deux largeurs (couleurs identiques partout) ; place dans la carte à toutes.
      const contrastes = width === 320 || width === 1280;
      for (const v of Object.keys(VERDICT_BADGES)) {
        ecarts.push(...await controlerBadge(page, v, `${width} px, texte ${taille}, ${v}`, contrastes));
      }
      await context.close();
    }
  }
  assert.deepEqual(ecarts, []);
});
