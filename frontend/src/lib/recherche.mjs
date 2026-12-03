/**
 * L89, 2e passe (revue UX M1, absorbe L129) — comparaison de la recherche de /learning.
 * Les deux côtés (requête et texte d'une fiche) passent par la même forme : minuscules, accents retirés
 * (« évaluation » ⇔ « evaluation »), trait d'union et toute espace (insécables comprises, L87) lus comme
 * une espace simple, espaces repliées. Module pur en .mjs, testé par tests/l89-recherche-alias.test.mjs.
 */

/** @param {string} texte @returns {string} */
export function normaliserRecherche(texte) {
  return texte
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[-\s]+/g, ' ')
    .trim();
}

/** Le texte contient-il la requête ? Une requête vide correspond à tout. @param {string} texte @param {string} requete */
export function correspond(texte, requete) {
  const q = normaliserRecherche(requete);
  return q === '' || normaliserRecherche(texte).includes(q);
}
