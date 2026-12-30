/**
 * L145 — avertissement de retard de revue (RevueContenu.astro), recalculé au jour du visiteur : le site est
 * statique, une page passe en retard sans nouveau build. Installé par BaseLayout, donc sur toutes les pages :
 * à une navigation interne, la page suivante est corrigée AVANT d'être montrée. Corrigée après, l'avertissement
 * qui apparaît décale la page une fois l'ancre atteinte (lien d'une Nouveauté vers une carte d'outil).
 */
import { jourParis } from './jour-paris.mjs';

/** @param {Document} doc @param {Date} [maintenant] */
export function actualiserRetard(doc, maintenant = new Date()) {
  const aujourdhui = jourParis(maintenant);
  for (const bloc of doc.querySelectorAll('[data-revue]')) {
    const prochaine = bloc.getAttribute('data-revue-prochaine');
    const retard = bloc.querySelector('[data-revue-retard]');
    if (prochaine && retard) retard.toggleAttribute('hidden', aujourdhui <= prochaine);
  }
}

export function installerRetardRevue() {
  actualiserRetard(document);
  document.addEventListener('astro:before-swap', (e) => actualiserRetard(e.newDocument));
}
