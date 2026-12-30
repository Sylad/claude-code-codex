// L145 — l'avertissement « Revue en retard » et la date du jour des tests. Le 30-12-2026, huit jours après
// l'échéance de revue, deux tests devenaient rouges sans qu'une ligne ait changé. Ici, sur les cinq pages de
// contenu, l'état « à jour » et l'état « en retard » sont joués exprès, quels que soient le jour réel et le jour
// du build (tests/lib/horloge.mjs). Mesuré sur le site CONSTRUIT (`npx astro build` avant).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { pageReady, setupBrowser, worstPixelContrast } from './lib/e2e-dist.mjs';
import { ETATS_REVUE, HORLOGE_PAR_DEFAUT } from './lib/horloge.mjs';
import { withViteSsr } from './lib/vite-ssr.mjs';
import { PAGES_REVUES, jourParis } from '../src/lib/revue-contenu.mjs';

const RETARD = '[data-revue-retard]';
const JOUR_MS = 86_400_000;

// Bloc de revue : débordement de la page, texte qui sort du bloc, avertissement qui touche ses voisins.
const MESURE = () => {
  const bloc = document.querySelector('[data-revue]');
  const cadre = bloc.getBoundingClientRect();
  const boite = (el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect();
  };
  const lignes = [bloc.querySelector('p'), bloc.querySelector('[data-revue-retard]'), bloc.querySelector('summary')]
    .filter((el) => el.getClientRects().length).map(boite);
  return {
    deborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    sorties: lignes.filter((b) => b.left < cadre.left || b.right > cadre.right || b.bottom > cadre.bottom).length,
    chevauchements: lignes.filter((b, i) => i > 0 && b.top < lignes[i - 1].bottom - 0.5).length,
  };
};

const FENETRES = [[320, 844, '100%'], [390, 844, '100%'], [390, 844, '200%'], [844, 390, '100%'], [1440, 900, '100%']];

// Écarts du bloc de revue de `chemin` dans une fenêtre, l'horloge du navigateur étant à l'état `etat`.
async function ecartsDuBloc(env, chemin, etat, [width, height, police]) {
  const context = await env.browser.newContext({ viewport: { width, height }, horloge: ETATS_REVUE[etat] });
  const page = await context.newPage();
  await page.goto(`${env.base}${chemin}`, { waitUntil: 'load' });
  await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, police);
  await pageReady(page);
  const m = await page.evaluate(MESURE);
  const visible = await page.locator(RETARD).isVisible();
  const constats = [
    m.deborde > 0 && `la page déborde de ${m.deborde} px`,
    m.sorties > 0 && `${m.sorties} texte(s) hors du bloc de revue`,
    m.chevauchements > 0 && `${m.chevauchements} ligne(s) du bloc se chevauchent`,
    visible !== (etat === 'en retard') && `avertissement visible : ${visible}`,
    ...(visible ? await ecartsDeLecture(page) : []),
  ];
  await context.close();
  return constats.filter(Boolean).map((c) => `${width} px, police ${police} : ${c}`);
}

// Le sens est dit en toutes lettres, pas par la seule couleur, et le texte tient 4,5:1 au pire pixel.
async function ecartsDeLecture(page) {
  const texte = await page.locator(RETARD).innerText();
  const { worst, glyphs } = await worstPixelContrast(page, RETARD);
  return [
    !/Revue en retard\s: des informations de cette page peuvent être périmées\./u.test(texte) && `texte « ${texte} »`,
    (glyphs <= 20 || worst < 4.5) && `contraste ${worst.toFixed(2)}:1 (${glyphs} px)`,
  ];
}

for (const etat of Object.keys(ETATS_REVUE)) {
  for (const { chemin } of Object.values(PAGES_REVUES)) {
    test(`L145 — ${chemin}, revue ${etat} : avertissement juste, lisible, sans débordement`, { timeout: 180_000 }, async (t) => {
      const env = await setupBrowser(t);
      if (!env) return;
      const constats = [];
      for (const fenetre of FENETRES) constats.push(...await ecartsDuBloc(env, chemin, etat, fenetre));
      assert.deepEqual(constats, []);
    });
  }
}

test('L145 — sans JavaScript, le build décide : avertissement caché à temps, visible en retard', { timeout: 120_000 }, async (t) => {
  await withViteSsr([], async (load) => {
    const { default: RevueContenu } = await load('/src/components/site/RevueContenu.astro');
    const container = await AstroContainer.create();
    // Le build refuse une revue datée du futur (verifierRevues) : son jour « à jour » est celui de la revue la plus
    // récente, et la page rendue est celle-là.
    const [cle, { derniereRevue }] = Object.entries(PAGES_REVUES).sort(([, a], [, b]) => a.derniereRevue.localeCompare(b.derniereRevue)).at(-1);
    const jours = { ...ETATS_REVUE, 'à jour': Date.parse(`${derniereRevue}T12:00:00Z`) };
    for (const [etat, maintenant] of Object.entries(jours)) {
      t.mock.timers.enable({ apis: ['Date'], now: maintenant });
      const html = await container.renderToString(RevueContenu, { props: { page: cle, compact: true } });
      t.mock.timers.reset();
      const balise = /<p data-revue-retard[^>]*>/.exec(html)?.[0];
      assert.ok(balise, 'avertissement absent du HTML');
      assert.equal(/ hidden\b/.test(balise.replace(/class="[^"]*"/, '')), etat === 'à jour', `build ${etat} : ${balise}`);
    }
  });
});

test('L145 — aucun test ne mesure une page à la date réelle : le jour du navigateur est fixé', { timeout: 60_000 }, async (t) => {
  const env = await setupBrowser(t);
  if (!env) return;
  const page = await env.browser.newPage();
  await page.goto(`${env.base}/ecosystem/`, { waitUntil: 'load' });
  const lu = await page.evaluate(() => [new Date().getTime(), Date.now()]);
  for (const ms of lu) assert.ok(ms >= HORLOGE_PAR_DEFAUT && ms < HORLOGE_PAR_DEFAUT + JOUR_MS / 24, `${new Date(ms).toISOString()} au lieu du ${jourParis(new Date(HORLOGE_PAR_DEFAUT))}`);
  await page.close();

  // Un navigateur lancé sans setupBrowser échappe à l'horloge : il l'appelle lui-même (fixerHorloge).
  const dossier = new URL('./', import.meta.url);
  const oublis = readdirSync(dossier).filter((f) => f.endsWith('.test.mjs')).filter((f) => {
    const code = readFileSync(new URL(f, dossier), 'utf8');
    return /chromium\.launch\(/.test(code) && !/fixerHorloge\(/.test(code);
  });
  assert.deepEqual(oublis, []);
});
