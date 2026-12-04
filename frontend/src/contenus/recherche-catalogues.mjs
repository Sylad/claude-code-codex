/**
 * L135 — libellé du champ de recherche des catalogues /learning et /videos, une source par langue
 * (LearningCatalog.vue, VideosCatalog.vue). Sous /en/ la page reste en français (bandeau « Not translated
 * yet. »), mais le libellé de recherche, lui, est en anglais. `debut` passe à la ligne ; `fin` reste insécable
 * (L124 : pas de coupure au trait d'union de « mot-clé) », et le libellé tient à 320 px, texte à 200 %).
 */
export const RECHERCHE_CATALOGUES = {
  fr: {
    learning: { debut: 'Rechercher une source (auteur, sujet, ', fin: 'mot-clé)' },
    videos: { debut: 'Rechercher une chaîne ou une vidéo (auteur, sujet, ', fin: 'mot-clé)' },
  },
  en: {
    learning: { debut: 'Search sources (author, topic, ', fin: 'keyword)' },
    videos: { debut: 'Search channels or videos (author, topic, ', fin: 'keyword)' },
  },
};

/** Libellé de recherche d'un catalogue dans une langue (« fr » si la langue est inconnue). */
export function libelleRecherche(catalogue, langue) {
  return (RECHERCHE_CATALOGUES[langue] ?? RECHERCHE_CATALOGUES.fr)[catalogue];
}
