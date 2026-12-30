/**
 * L21 — revue régulière du contenu (consigne de Sylvain du 02-10) : chaque page de contenu porte la date
 * de sa dernière revue, son rythme et la date de la prochaine. Une revue en retard se voit sur la page
 * (au build, et dans le navigateur le jour où elle passe en retard sans nouveau build).
 * Module pur (pages Astro et node --test) ; les dates passent par format-date.mjs.
 *
 * À chaque revue : mettre à jour `derniereRevue`, `corrige`, `perimes` et `nonVerifie` de la page,
 * ajouter les actualités sourcées dans `src/data/veille-ecosysteme.mjs`.
 */
import { formatDay } from './format-date.mjs';
import { jourParis } from './jour-paris.mjs';

/** Rythme de revue : tous les 30 jours (la veille hebdomadaire alimente la revue mensuelle). */
export const RYTHME_JOURS = 30;

const JOUR_MS = 86_400_000;

/** @param {string} day */
function jourValide(day) {
  const ok = typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
    && new Date(`${day}T12:00:00Z`).toISOString().slice(0, 10) === day;
  if (!ok) throw new Error(`date invalide : ${JSON.stringify(day)} (attendu YYYY-MM-DD, jour existant)`);
  return new Date(`${day}T00:00:00Z`);
}

/** Jour calendaire UTC d'un instant, « YYYY-MM-DD ». @param {Date} d */
const jourDe = (d) => d.toISOString().slice(0, 10);

export { jourParis };

/**
 * @typedef {{ label: string, href: string }} Source
 * @typedef {{ texte: string, source: Source, releve: string }} Perime
 * @typedef {{ chemin: string, titre: string, derniereRevue: string, corrige: string[], perimes: Perime[], nonVerifie: string[] }} PageRevue
 */

/** @type {Record<string, PageRevue>} */
export const PAGES_REVUES = {
  ecosystem: {
    chemin: '/ecosystem/',
    titre: 'Écosystème',
    derniereRevue: '2026-12-30',
    corrige: [
      'Descriptions de code-review et de security-guidance réécrites d’après le catalogue officiel d’Anthropic.',
      'Versions 2.1.337, 2.1.349 et 2.1.354 de Claude Code ajoutées aux actualités, d’après leur note de version.',
      'Les 42 adresses de source des 42 entrées ont été ouvertes : toutes répondent.',
    ],
    perimes: [],
    nonVerifie: [
      'Les commandes d’installation n’ont pas été rejouées une à une.',
    ],
  },
  theory: {
    chemin: '/theory/',
    titre: 'Théorie',
    derniereRevue: '2026-12-30',
    corrige: [
      'Modèles : Opus 5.6 et Sonnet 5.6 remplacent les 5.5 ; tarifs et longueurs minimales du cache relus dans la documentation.',
      'Hooks, skills, serveurs MCP et plugins : une quinzaine de points mis à jour (code de sortie 2 selon l’événement, seul champ obligatoire du manifeste, outils Glob et Grep absents par défaut sur macOS et Linux).',
      'Slack retiré des surfaces de Claude Code : l’ancienne intégration est arrêtée, Claude Tag la remplace sur les offres Team et Enterprise.',
      'Liens de source des plugins remis à leur adresse actuelle.',
    ],
    perimes: [],
    nonVerifie: [
      'La référence des hooks n’a pas été relue en entier : les événements cités, leurs champs et l’effet du code de sortie 2 l’ont été.',
      'Les exemples de configuration n’ont pas été rejoués.',
    ],
  },
  learning: {
    chemin: '/learning/',
    titre: 'Learning',
    derniereRevue: '2026-12-30',
    corrige: [
      'Rythme de publication des 13 sources relevé sur leur flux ou leur page d’accueil : Chain of Thought, Source Code et le blog de Chip Huyen ont ralenti, la page le dit.',
      'AINews est passé chez Latent Space ; adresses de Latent Space, de Hamel Husain et de The Bearded Bear mises à jour.',
    ],
    perimes: [],
    nonVerifie: [
      'Le contenu des articles n’a pas été relu : seuls les titres et les dates l’ont été.',
    ],
  },
  videos: {
    chemin: '/videos/',
    titre: 'Vidéos',
    derniereRevue: '2026-12-30',
    corrige: [
      'L’entretien sur le succès surprise de Claude Code est celui de Boris Cherny seul, dans The MAD Podcast (août 2025) : auteur, invité et date corrigés.',
      'Chaînes d’Anthropic, d’IndyDevDan et de Cole Medin : description et rythme mis à jour.',
      'Toutes les chaînes citées publient encore ; la plus ancienne dernière vidéo date du 11 octobre 2026.',
    ],
    perimes: [],
    nonVerifie: [
      'Les vidéos n’ont pas été revisionnées : titre, auteur et date viennent de YouTube.',
    ],
  },
  outils: {
    chemin: '/case-studies/',
    titre: 'Outils testés',
    derniereRevue: '2026-12-30',
    corrige: [
      'Étoiles, licences et dates de dernier push des 49 outils relevées par l’API GitHub le 30 décembre 2026 : tous existent, aucun verdict ne change.',
      'Deux défauts corrigés par leurs auteurs, vérifiés en bac à sable : l’aide de l’installation de claude-mem n’installe plus rien, le mode à blanc de claude-code-templates n’écrit plus rien.',
      'Vibe Kanban : la société éditrice, bloop, a annoncé sa fermeture ; le projet continue en open source, maintenu par la communauté.',
      'Motifs de verdict relus dans la documentation des éditeurs et réécrits : claude-context (déploiement local documenté), ccproxy (pip possible), code-review-graph (mode à blanc déjà présent au test, désinstallation ajoutée depuis), SuperClaude (installation documentée en anglais, déjà au test), claude-mem (désinstallation déjà présente au test), Token Optimizer (licence non commerciale, avec une permission pour les petites structures).',
      'Études de cas : deux liens morts retirés ou corrigés, quatre adresses déplacées mises à jour.',
      'Huit fiches : nombre de plugins, d’agents, de composants ou de styles comparé au README ou à la documentation du jour.',
      'RTK : attribué à ses auteurs, rtk-ai, et licence complétée. treg : statistiques d’usage désormais désactivées par défaut. ccproxy, drona23 et warhammer40k : état actuel ajouté.',
    ],
    perimes: [],
    nonVerifie: [
      'Quatre outils seulement ont été relancés en bac à sable (claude-mem, claude-code-templates, skills, SkillSpector) : les autres verdicts gardent la date de leur essai.',
      'Au 30 décembre 2026, le motif de 42 verdicts sur 48 n’a pas été relu dans la documentation de l’éditeur.',
      'Les économies mesurées avec RTK datent du 31 octobre 2026.',
      'Outils essayés depuis novembre : leurs versions et leurs mesures restent celles du jour de l’essai.',
      'Versions et chiffres d’AetherWX : ils n’ont pas pu être comparés à une source publique.',
    ],
  },
};

/** Jour de la prochaine revue, « YYYY-MM-DD ». @param {string} derniere */
export function prochaineRevue(derniere) {
  return jourDe(new Date(jourValide(derniere).getTime() + RYTHME_JOURS * JOUR_MS));
}

/**
 * État de revue d'une page à un instant donné (le jour de Paris de `maintenant`).
 * @param {string} derniere « YYYY-MM-DD »
 * @param {Date} maintenant
 */
export function etatRevue(derniere, maintenant) {
  const prochaine = prochaineRevue(derniere);
  const jour = jourValide(jourParis(maintenant));
  const joursDeRetard = Math.round((jour.getTime() - jourValide(prochaine).getTime()) / JOUR_MS);
  return {
    derniere,
    prochaine,
    derniereLabel: formatDay(derniere),
    prochaineLabel: formatDay(prochaine),
    enRetard: joursDeRetard > 0,
    joursDeRetard: Math.max(0, joursDeRetard),
  };
}

/**
 * Garde du build : chaque page a une date valide qui n'est pas dans le futur (jour de Paris).
 * @param {Date} maintenant
 */
export function verifierRevues(maintenant) {
  const aujourdhui = jourParis(maintenant);
  for (const [cle, p] of Object.entries(PAGES_REVUES)) {
    jourValide(p.derniereRevue);
    if (p.derniereRevue > aujourdhui) throw new Error(`revue ${cle} : date dans le futur (${p.derniereRevue} > ${aujourdhui})`);
    for (const x of p.perimes) {
      jourValide(x.releve);
      if (!x.source?.href?.startsWith('https://')) throw new Error(`revue ${cle} : élément périmé sans source`);
    }
  }
}
