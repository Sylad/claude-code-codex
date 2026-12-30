// L150 — parcours de pages de front. Un balayage « toutes les pages × toutes les largeurs » attend surtout le
// navigateur (chargement, images de rendu, captures) : une page après l'autre, un seul fichier de tests durait
// 310 s et faisait à lui seul la durée de la porte. Ici, les mêmes cas sont répartis sur quelques pages.
// Module pur (sans Playwright) : tests/l150-de-front.test.mjs.

/** Pages ouvertes en même temps par un balayage (un fichier de tests = un navigateur). */
export const PAGES_DE_FRONT = 4;

/**
 * Joue `corps(cas, poste)` sur chaque cas, au plus `n` à la fois, et rend les résultats DANS L'ORDRE DES CAS.
 * `ouvrir(numero)` prépare un poste (sa page), gardé d'un cas à l'autre ; `fermer(poste)` le referme toujours.
 * La première erreur arrête la distribution et remonte telle quelle, les postes refermés.
 */
export async function deFront(cas, corps, { n = PAGES_DE_FRONT, ouvrir = () => null, fermer = () => {} } = {}) {
  const liste = [...cas];
  const resultats = new Array(liste.length);
  let suivant = 0;
  let echec = null;
  const servir = async (poste) => {
    while (!echec && suivant < liste.length) {
      const i = suivant++;
      resultats[i] = await corps(liste[i], poste);
    }
  };
  const noter = (e) => { echec ??= { erreur: e }; };
  await Promise.all(Array.from({ length: Math.min(n, liste.length) }, async (_, numero) => {
    try {
      const poste = await ouvrir(numero);
      try { await servir(poste); } finally { await fermer(poste); }
    } catch (e) { noter(e); }
  }));
  if (echec) throw echec.erreur;
  return resultats;
}

/** Chaque route à chaque largeur, largeur par largeur : les cas d'un balayage. */
export const largeursEtRoutes = (largeurs, routes) => largeurs.flatMap((width) => routes.map((route) => ({ width, route })));

/**
 * `deFront` avec une page par poste, chacune dans son contexte (`options` de newContext). `corps(page, cas, outils)`
 * règle lui-même la fenêtre (setViewportSize) ; `outils` est ce que rend `preparer(page, context)`.
 */
export const pagesDeFront = (browser, options, cas, corps, { n = PAGES_DE_FRONT, preparer = () => {} } = {}) =>
  deFront(cas, (c, { page, outils }) => corps(page, c, outils), {
    n,
    ouvrir: async () => {
      const context = await browser.newContext(options);
      const page = await context.newPage();
      return { context, page, outils: await preparer(page, context) };
    },
    fermer: ({ context }) => context.close(),
  });
