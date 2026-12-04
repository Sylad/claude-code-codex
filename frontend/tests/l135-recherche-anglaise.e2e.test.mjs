// L135 — sous /en/, le libellé du champ de recherche de /learning et /videos est en anglais (la page est
// <html lang="en"> ; son texte reste français, bandeau « Not translated yet. ») ; sur les pages françaises il ne
// change pas. Lu sur le site CONSTRUIT (`npx astro build` avant). La tenue du libellé anglais à 320 px, texte
// à 200 % et espacements 1.4.12, est mesurée par tests/l124-learning-320.e2e.test.mjs (routes /en/ comprises).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST } from './lib/e2e-dist.mjs';
import { RECHERCHE_CATALOGUES } from '../src/contenus/recherche-catalogues.mjs';

const html = (...chemin) => readFileSync(join(DIST, ...chemin, 'index.html'), 'utf8');

/** Le <label for=id> du champ, son texte (balises retirées, espaces ramenées) et ses attributs. */
function libelle(h, id) {
  const m = h.match(new RegExp(`<label\\b([^>]*\\bfor="${id}"[^>]*)>([\\s\\S]*?)</label>`));
  assert.ok(m, `libellé du champ ${id} absent`);
  const texte = m[2].split('<').map((x, i) => (i === 0 ? x : x.slice(x.indexOf('>') + 1))).join('')
    .replace(/&nbsp;|&#160;| /g, ' ').replace(/\s+/g, ' ').trim();
  return { attributs: m[1], texte };
}

const CAS = [['learning', 'learning-recherche'], ['videos', 'videos-recherche']];

for (const [page, id] of CAS) {
  test(`L135 — /en/${page}/ : aucun « Rechercher », libellé de recherche anglais marqué lang="en"`, () => {
    const h = html('en', page);
    assert.match(h, /<html[^>]*\blang="en"/);
    assert.doesNotMatch(h, /Rechercher/, `« Rechercher » encore présent sur /en/${page}/`);
    const { attributs, texte } = libelle(h, id);
    const { debut, fin } = RECHERCHE_CATALOGUES.en[page];
    assert.equal(texte, `${debut}${fin}`);
    assert.match(texte, /^Search /);
    assert.match(attributs, /\blang="en"/, 'le libellé anglais est dans le texte français (<div lang="fr">) : il porte lang="en"');
    assert.doesNotMatch(h, /placeholder="[^"]*[ÀÂÇÉÈÊËÎÏÔÛÙÜàâçéèêëîïôûùü]/, 'placeholder en français');
  });

  test(`L135 — /${page}/ : libellé de recherche français inchangé, sans lang="en"`, () => {
    const { attributs, texte } = libelle(html(page), id);
    const attendu = page === 'learning'
      ? 'Rechercher une source (auteur, sujet, mot-clé)'
      : 'Rechercher une chaîne ou une vidéo (auteur, sujet, mot-clé)';
    assert.equal(texte, attendu);
    assert.doesNotMatch(attributs, /\blang=/);
  });
}
