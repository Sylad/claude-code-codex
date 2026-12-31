// Outils communs aux tests navigateur sur le site CONSTRUIT (frontend/dist) :
// petit serveur statique + Chromium via playwright-core (échec du test s'il manque, L151).
// Repris d'evatosorus (L13).
import { after } from 'node:test';
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { fixerHorloge } from './horloge.mjs';

export const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
};

function serveDist() {
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (path.includes('..')) { res.writeHead(400).end(); return; }
    let file = join(DIST, path);
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    // L28 — comme Cloudflare Pages : une adresse inconnue reçoit le 404.html de la racine, avec le statut 404
    // (sans 404.html, Pages servirait l'accueil en 200 ; ici, réponse vide en 404).
    // L112 — Pages sert le 404.html le plus proche : dist/en/404.html sous /en/.
    if (!existsSync(file)) {
      const page404 = path.startsWith('/en/') && existsSync(join(DIST, 'en', '404.html')) ? join(DIST, 'en', '404.html') : join(DIST, '404.html');
      if (!existsSync(page404)) { res.writeHead(404).end(); return; }
      res.writeHead(404, { 'content-type': TYPES['.html'] }).end(readFileSync(page404));
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// Sur une machine où des interfaces réseau naissent et meurent sans cesse (nœud Kubernetes : veth des pods
// sur cni0), Chromium abandonne la navigation en cours à chaque changement, même vers 127.0.0.1 :
// `net::ERR_NETWORK_CHANGED` (un ou deux tests au hasard sur quatre passages de la suite le 2026-12-01). Ce n'est pas un défaut du
// site : on relance alors la même navigation (deux fois au plus) ; toute autre erreur remonte telle quelle.
// L130 (03-12) : la coupure frappe aussi une requête de la page (feuille de style, script, police) sans faire
// échouer `goto` : la page se mesurait alors sans sa CSS (vu par l106 : pastille de 304 px en Times New Roman,
// marge de 8 px du <body>, aucune police déclarée). Une requête coupée PENDANT la navigation la fait relancer
// de même ; une requête qui échoue pour une autre raison ne relance rien (le défaut reste visible).
// L131 : une feuille de style encore coupée au troisième essai fait échouer `goto` (sinon le test mesurait une
// page sans CSS) ; une autre requête encore coupée (script, police) laisse la page telle quelle.
const COUPURE_RESEAU = /net::ERR_NETWORK_CHANGED/;
// L150 : une coupure APRÈS `load` (îlot hydraté à l'écran, puis import de mermaid) ne relance plus `goto`, déjà
// rendu : elle est notée ici, et c'est `pageStable` qui relance la page.
const REPRISES = new WeakMap();
/** Relance `page.goto` (deux fois au plus) quand la navigation ou une de ses requêtes est coupée par `coupure`. */
export function reprendreGoto(page, coupure = COUPURE_RESEAU) {
  const goto = page.goto.bind(page);
  let coupee = false;
  let feuillesCoupees = [];
  let prevenir = () => {};
  let essais = 0; // chargements depuis le dernier `goto` du test, relances de `pageStable` comprises
  const suivi = { coupee: () => coupee, epuise: () => essais >= 3, survenue: null, relancer: null };
  REPRISES.set(page, suivi);
  page.on('requestfailed', (requete) => {
    if (!coupure.test(String(requete.failure()?.errorText))) return;
    coupee = true;
    prevenir();
    if (requete.resourceType() === 'stylesheet') feuillesCoupees.push(requete.url());
  });
  const charger = async (url, options) => {
    for (;;) {
      essais++;
      coupee = false;
      feuillesCoupees = [];
      suivi.survenue = new Promise((ok) => { prevenir = ok; });
      let reponse;
      try {
        reponse = await goto(url, options);
      } catch (e) {
        if (suivi.epuise() || !coupure.test(String(e?.message))) throw e;
        // Chromium ouvre alors sa page d'erreur : relancer avant qu'elle ne soit chargée ferait échouer le
        // nouvel essai (« interrupted by another navigation to chrome-error://chromewebdata/ »).
        await page.waitForURL(/^chrome-error:/, { timeout: 5_000 }).catch(() => {});
        await page.waitForLoadState('load').catch(() => {});
        continue;
      }
      if (!coupee) return reponse;
      if (suivi.epuise()) {
        if (feuillesCoupees.length) {
          throw new Error(`${url} : feuille de style coupée après 3 essais (${feuillesCoupees.join(', ')}) — page non mesurable sans sa CSS`);
        }
        return reponse;
      }
    }
  };
  page.goto = (url, options) => {
    essais = 0;
    suivi.relancer = async () => {
      if (String(url).includes('#')) await goto('about:blank'); // même adresse avec une ancre : rien ne serait rechargé
      return charger(url, options);
    };
    return charger(url, options);
  };
  return page;
}
function reprendreNavigationsCoupees(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (...args) => {
    const context = await newContext(...args);
    const newPage = context.newPage.bind(context);
    context.newPage = async () => reprendreGoto(await newPage());
    return context;
  };
  // browser.newPage passe par this.newContext : couvert aussi.
}

// L123 — Chromium headless sans affichage : avec DISPLAY ou WAYLAND_DISPLAY (WSLg sous WSL2), le navigateur s'y
// connecte et, affichage « froid », n'a rendu sa première image qu'au bout de ~96 s (mesuré le 2026-12-02 : six
// navigateurs lancés ensemble, 96 à 99 s chacun, 171 ms sans ces deux variables, avec ou sans GPU ni D-Bus) :
// requestAnimationFrame muet, clics de Playwright jamais « stables », îlots non hydratés, ~70 tests de la porte
// en délai dépassé. Un navigateur headless n'en a pas besoin ; tous les lancements des tests passent par ici.
export const SANS_AFFICHAGE = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => k !== 'DISPLAY' && k !== 'WAYLAND_DISPLAY'),
);
/** Options de `chromium.launch` des tests (headless, sans affichage), complétées par `options`. */
export const lancement = (options = {}) => ({ env: SANS_AFFICHAGE, ...options });

// L150 — un navigateur et un serveur par FICHIER de tests (node --test : un processus par fichier), lancés au
// premier test qui en a besoin et fermés à la fin du fichier ; avant, chaque test lançait les siens (221 appels).
let navigateur = null;
let serveur = null;
after(async () => {
  await (await navigateur?.catch(() => null))?.close();
  const s = await serveur;
  if (s) await new Promise((r) => { s.close(r); s.closeAllConnections(); });
});

async function navigateurPartage(chromium) {
  // Un navigateur mort (plantage) ne condamne pas les tests suivants du fichier : il est relancé.
  const connu = navigateur;
  if (connu && !(await connu.catch(() => null))?.isConnected() && navigateur === connu) navigateur = null;
  navigateur ??= chromium.launch(lancement());
  return navigateur;
}

// Le navigateur vu par un test : mêmes méthodes, mais ses contextes lui appartiennent (refermés à sa fin) et
// naissent tous avec la reprise des coupures et l'horloge des tests. `newPage` passe par ce `newContext`.
function vueDuTest(t, partage) {
  const ouverts = new Set();
  let fini = false; // un test arrêté par son délai continue de tourner : il n'ouvre plus rien
  const vue = Object.create(partage);
  vue.newContext = async (...args) => {
    const context = fini ? null : await partage.newContext(...args);
    if (fini) {
      await context?.close();
      throw new Error('test terminé : plus de contexte dans le navigateur partagé');
    }
    ouverts.add(context);
    context.on('close', () => ouverts.delete(context));
    return context;
  };
  vue.contexts = () => [...ouverts];
  reprendreNavigationsCoupees(vue);
  fixerHorloge(vue); // L145 : aucune page mesurée à la date réelle
  t.after(() => {
    fini = true;
    return Promise.all([...ouverts].map((c) => c.close()));
  });
  return vue;
}

/** Installe le Chromium attendu par le playwright-core du dépôt, sans retirer ceux des autres projets (cache partagé). */
export const INSTALLER_CHROMIUM = 'cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium';

/**
 * Renvoie { browser, base } pour le test `t` ; ses contextes se ferment avec lui.
 * L151 : sans playwright-core ou sans Chromium, le test ÉCHOUE. Il passait avant en « skip » : playwright-core
 * avancé sans son Chromium, tous les tests navigateur se sautaient et la porte restait verte.
 */
export async function setupBrowser(t) {
  let chromium;
  try {
    const require = createRequire(new URL('../../package.json', import.meta.url));
    ({ chromium } = require('playwright-core'));
  } catch (cause) {
    throw new Error('playwright-core ne se charge pas : test navigateur non joué. S’il manque, depuis la racine du dépôt : cd frontend && ../scripts/avec-node.sh npm ci', { cause });
  }
  let partage;
  try {
    partage = await navigateurPartage(chromium);
  } catch (cause) {
    throw new Error(`Chromium ne se lance pas : test navigateur non joué (${String(cause.message).split('\n')[0]}). S’il manque, depuis la racine du dépôt : ${INSTALLER_CHROMIUM}`, { cause });
  }
  serveur ??= serveDist();
  return { browser: vueDuTest(t, partage), base: `http://127.0.0.1:${(await serveur).address().port}` };
}

// L80 — page prête à être mesurée, sur signal et non après un délai (sous la charge de la porte,
// la mesure partait avant) : îlots `client:load` hydratés (la barre de navigation : son fond change
// quand on défile), polices chargées, images visibles décodées (dont le fond fixe du site).
export async function pageReady(page, timeout = 60_000) {
  await page.waitForFunction(() => !document.querySelector('astro-island[client="load"][ssr]'), null, { timeout });
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visible = (img) => {
      const r = img.getBoundingClientRect();
      return r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    };
    // Une image cassée se voit par ailleurs ; ici on n'attend que la fin du décodage.
    await Promise.all([...document.images].filter(visible).map((img) => img.decode().catch(() => {})));
  });
}

// L80 — après un défilement : l'évènement `scroll` n'est émis qu'à l'image suivante, le composant
// (barre de navigation) se met à jour après, et sa transition de couleur (300 ms) démarre au calcul
// de style suivant. Attendre deux images puis amener à leur fin les animations finies : la page est
// dans l'état qu'un visiteur voit une fois le défilement fini, avant la première capture (mesuré
// sous charge avant L80 : 57 mesures où le fond de la barre changeait entre les deux captures).
export async function settleAfterScroll(page) {
  await page.evaluate(async () => {
    for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r));
    for (const a of document.getAnimations()) {
      if (Number.isFinite(a.effect?.getComputedTiming().endTime)) a.finish();
    }
  });
}

// Contraste au PIRE PIXEL d'un texte posé sur un fond non uni (image de fond).
// Deux captures de la boîte de l'élément : texte transparent (le fond vu derrière les
// lettres), puis texte visible ; les pixels qui changent et sont proches de la couleur
// du texte sont le cœur des glyphes. Pour chacun : contraste couleur du texte / pixel du fond.
// Renvoie { worst, glyphs } (ratio minimal, nombre de pixels de glyphes mesurés).
// `ring` (pixels de capture) : chaque pixel de glyphe se compare aussi au fond de son voisinage
// (carré de côté 2·ring+1) — le fond AUTOUR des lettres, pas seulement dessous ; avec un halo
// (text-shadow), c'est le bord du halo qui compte, pas son cœur (L74).
// Texte semi-transparent (`text-claude/70`, `opacity`) : la couleur vue d'un glyphe est la couleur
// du texte composée avec son alpha (et l'opacité des ancêtres) sur le pixel du fond dessous ; c'est
// elle qui sert à reconnaître le glyphe et à calculer le contraste (revue L74 r1 : sans cela, 0 glyphe
// reconnu, texte ignoré).
export async function worstPixelContrast(page, selector, { ring = 0 } = {}) {
  const el = page.locator(selector).first();
  // L21 : un élément sous le pli (bloc de revue ajouté au-dessus) se mesure une fois amené dans la vue ;
  // la capture découpée ne sait lire que la fenêtre visible.
  await el.scrollIntoViewIfNeeded();
  await settleAfterScroll(page);
  const box = await el.boundingBox();
  const clip = { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.ceil(box.width), height: Math.ceil(box.height) };
  const { color, opacity } = await el.evaluate((n) => {
    let o = 1;
    for (let p = n; p; p = p.parentElement) o *= Number(getComputedStyle(p).opacity);
    return { color: getComputedStyle(n).color, opacity: o };
  });
  await el.evaluate((n) => { n.dataset.prevColor = n.style.color; n.style.setProperty('color', 'transparent', 'important'); });
  const bg = await page.screenshot({ clip, animations: 'disabled' });
  await el.evaluate((n) => { n.style.color = n.dataset.prevColor; delete n.dataset.prevColor; });
  const fg = await page.screenshot({ clip, animations: 'disabled' });
  // L80 : les deux captures doivent montrer la même mise en page ; sinon la mesure compare un texte
  // à autre chose que son fond. Le dire plutôt que rendre un ratio faux.
  const after = await el.boundingBox();
  if (['x', 'y', 'width', 'height'].some((k) => Math.abs(after[k] - box[k]) > 0.5)) {
    throw new Error(`${selector} : la boîte a bougé pendant la mesure (${JSON.stringify(box)} → ${JSON.stringify(after)})`);
  }
  return page.evaluate(async ({ bg, fg, color, opacity, ring }) => {
    const load = async (b64) => {
      const img = new Image();
      img.src = `data:image/png;base64,${b64}`;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      return { data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height };
    };
    // La couleur calculée peut être en oklch ou porter un alpha : la ramener en sRGB + alpha via un canvas.
    const probe = document.createElement('canvas').getContext('2d');
    probe.fillStyle = color;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, bl, al] = probe.getImageData(0, 0, 1, 1).data;
    const alpha = (al / 255) * opacity;
    const [A, Bf] = [await load(bg), await load(fg)];
    const [a, b, W, Hh] = [A.data, Bf.data, A.w, A.h];
    const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
    const lum = (R, G, B) => 0.2126 * lin(R) + 0.7152 * lin(G) + 0.0722 * lin(B);
    // L150 : la luminance d'un pixel de capture (niveaux entiers) se lit dans une table ; mêmes valeurs que lum.
    const LIN = Float64Array.from({ length: 256 }, (_, c) => lin(c));
    const lumPixel = (j) => 0.2126 * LIN[a[j]] + 0.7152 * LIN[a[j + 1]] + 0.0722 * LIN[a[j + 2]];
    let worst = Infinity; let glyphs = 0;
    for (let i = 0; i < a.length; i += 4) {
      const diff = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      // Couleur vue du texte à ce pixel : composée avec son alpha sur le fond dessous.
      const er = r * alpha + a[i] * (1 - alpha);
      const eg = g * alpha + a[i + 1] * (1 - alpha);
      const eb = bl * alpha + a[i + 2] * (1 - alpha);
      const near = Math.abs(b[i] - er) + Math.abs(b[i + 1] - eg) + Math.abs(b[i + 2] - eb) < 60;
      if (diff < 30 || !near) continue;
      glyphs++;
      const L = lum(er, eg, eb);
      const p = i / 4; const x0 = p % W; const y0 = (p - x0) / W;
      for (let dy = -ring; dy <= ring; dy++) {
        for (let dx = -ring; dx <= ring; dx++) {
          const x = x0 + dx; const y = y0 + dy;
          if (x < 0 || y < 0 || x >= W || y >= Hh) continue;
          const j = (y * W + x) * 4;
          const B = lumPixel(j);
          const ratio = (Math.max(L, B) + 0.05) / (Math.min(L, B) + 0.05);
          if (ratio < worst) worst = ratio;
        }
      }
    }
    return { worst, glyphs };
  }, { bg: bg.toString('base64'), fg: fg.toString('base64'), color, opacity, ring });
}

// L88 — la césure (src/lib/cesure.mjs) est recalculée à l'image qui suit un changement de taille du <body> :
// on attend que son dernier calcul porte sur la mise en page courante. Tout test qui mesure des coupures
// de mots mesure la page qu'un visiteur voit, césure faite (L105 : mesurée avant son premier calcul, la
// page de /nouveautes/ montrait « chang|é » coupé environ une fois sur trois).
export async function attendreCesure(page, timeout = 15_000) {
  await page.waitForFunction(() => {
    const r = document.body.getBoundingClientRect();
    return document.documentElement.dataset.cesureMesure === `${r.width}x${r.height}`;
  }, null, { timeout });
}

// L150 — page au repos, sur signaux : îlots chargés et polices prêtes (pageReady), îlots `client:visible` à
// l'écran hydratés, leurs schémas dessinés ou en erreur, césure faite. Remplace `waitUntil: 'networkidle'`,
// qui ajoutait 500 ms de silence du réseau à chaque page sans rien dire de l'hydratation ni du dessin.
async function stabiliser(page, timeout) {
  await pageReady(page, timeout);
  await page.waitForFunction(() => {
    const vu = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
    return [...document.querySelectorAll('astro-island[client="visible"]')]
      .filter((ilot) => [...ilot.children].some(vu)) // l'îlot est en display: contents : ses enfants ont la boîte
      .every((ilot) => !ilot.hasAttribute('ssr') && [...ilot.querySelectorAll('[data-mermaid-inline]')]
        .every((x) => x.querySelector('svg') || ilot.querySelector('[role=alert]')));
  }, null, { timeout });
  await attendreCesure(page);
}

/**
 * Attend la page au repos, puis fait `geste(page)` (défiler jusqu'à un schéma : bref, sans attente) et `attendre(page)`
 * (son dessin : ne touche pas à la page, une relance peut donc l'abandonner en route).
 * Une requête coupée par le réseau depuis le dernier `goto` relance la page et rejoue le geste : trois
 * chargements au plus, ceux de `goto` compris ; toute autre erreur remonte telle quelle, sans rien relancer.
 * Une relance efface l'état posé dans la page depuis `goto` : le poser par `addInitScript` ou après cet appel.
 */
export async function pageStable(page, { geste = () => {}, attendre = () => {}, timeout = 60_000 } = {}) {
  const suivi = REPRISES.get(page);
  let gestes = Promise.resolve(); // un geste commencé avant une relance finit avant le suivant
  for (;;) {
    let abandon = false;
    const precedent = gestes;
    const repos = (async () => {
      await stabiliser(page, timeout);
      await precedent;
      if (abandon) return;
      const encours = Promise.resolve(geste(page));
      gestes = encours.catch(() => {}); // son erreur remonte par `repos`
      await encours;
      await attendre(page);
      await stabiliser(page, timeout);
    })();
    if (!suivi?.survenue || suivi.epuise()) return repos;
    // Une coupure peut laisser un îlot sans script : ne pas attendre alors un repos qui ne viendra pas.
    const erreur = await Promise.race([repos.then(() => null, (e) => e), suivi.survenue]);
    if (!suivi.coupee()) {
      if (erreur) throw erreur;
      return undefined;
    }
    abandon = true;
    await suivi.relancer();
  }
}

// L24 — contraste de l'en-tête de page (PageHero : sur-titre, titre, chapeau posés sur l'image de fond
// fixe du site). Une seule mesure pour page-hero, nouveautes-page et plan-page, qui la recopiaient :
// 6 largeurs × 3 défilements, chaque sélecteur doit trouver un élément, et en haut de page ses glyphes
// doivent être reconnus (sinon la mesure ne prouverait rien) ; seuil 4,5:1 au pire pixel.
export const LARGEURS_ENTETE = [320, 390, 768, 1024, 1440, 1920];
export const DEFILEMENTS_ENTETE = [0, 60, 100];
export const SEUIL_ENTETE = 4.5;
// Sélecteurs de chaque page, partagés avec le témoin (tests/l24-contraste-entete.e2e.test.mjs).
export const ENTETE_PAGEHERO = ['main section.codex-grid p:first-of-type', 'main section.codex-grid h1', 'main section.codex-grid h1 ~ p'];
export const ENTETE_NOUVEAUTES = ['.news-hero .news-eyebrow', '.news-hero h1', '.news-hero .news-lede'];
export const ENTETE_PLAN = ['.plan-hero .plan-eyebrow', '.plan-hero h1', '.plan-hero .plan-lede'];

// Contexte d'une largeur : même hauteur et même densité de pixels pour les trois tests.
export const contexteEntete = (browser, width) =>
  browser.newContext({ viewport: { width, height: width > 1000 ? 900 : 844 }, deviceScaleFactor: 2 });

// Mesure l'en-tête de `route` dans `page` (contexte créé par contexteEntete) aux défilements donnés.
// Lève une erreur d'assertion si un sélecteur ne trouve rien ou si, en haut de page, ses glyphes ne sont
// pas reconnus ; renvoie la liste des mesures sous le seuil (vide = conforme). `log` reçoit une ligne par
// mesure (t.diagnostic). `avantMesure(page)` s'exécute après le chargement : le témoin y casse l'en-tête.
// `ring` (L25) : comme worstPixelContrast, compare aussi chaque glyphe au fond AUTOUR de lui (0 par défaut,
// la mesure de L24) ; le sur-titre de l'accueil se mesure avec `ring: 2`, comme le texte orangé de L74.
export async function contrasteEntete(page, { base, route, selectors, log = () => {}, avantMesure, scrolls = DEFILEMENTS_ENTETE, ring = 0 }) {
  const width = page.viewportSize().width;
  const failures = [];
  await page.goto(`${base}${route}`, { waitUntil: 'load' });
  await pageReady(page);
  if (avantMesure) await avantMesure(page);
  for (const scroll of scrolls) {
    await page.evaluate((y) => window.scrollTo(0, y), scroll);
    await settleAfterScroll(page);
    for (const sel of selectors) {
      // Un sélecteur qui ne trouve rien est un échec, pas un « rien à mesurer » silencieux.
      if (!(await page.locator(sel).count())) throw new assert.AssertionError({ message: `${route} ${sel} @${width}px : sélecteur sans résultat` });
      const { worst, glyphs } = await worstPixelContrast(page, sel, { ring });
      log(`${route} ${sel} @${width}px y${scroll} : ${worst.toFixed(2)}:1 (${glyphs} px)`);
      // Défilé, le texte peut passer sous la barre fixe ; en haut de page, il doit être mesuré.
      if (scroll === 0 && glyphs <= 20) throw new assert.AssertionError({ message: `${route} ${sel} @${width}px : glyphes non détectés (${glyphs} px)` });
      if (glyphs > 20 && worst < SEUIL_ENTETE) failures.push(`${route} ${sel} @${width}px y${scroll} : ${worst.toFixed(2)}:1`);
    }
  }
  return failures;
}
