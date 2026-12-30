// L145 — la date du jour des tests navigateur : aucune page n'est mesurée à la date réelle. Vécu le 30-12-2026 :
// l'échéance de revue (22-12) passée, l'avertissement « Revue en retard » apparaissait sur cinq pages et deux
// tests, verts la veille de l'échéance, devenaient rouges sans qu'une ligne ait changé.
// Module pur (sans Playwright) : les deux jours viennent des dates de revue elles-mêmes, jamais du jour réel.
import { PAGES_REVUES, prochaineRevue } from '../../src/lib/revue-contenu.mjs';

const aMidi = (jour, plusJours = 0) => Date.parse(`${jour}T12:00:00Z`) + plusJours * 86_400_000;

/**
 * Les deux jours (ms) où TOUTES les pages sont dans le même état, même quand une seule vient d'être revue.
 * @param {Record<string, { derniereRevue: string }>} pages
 */
export function etatsRevue(pages) {
  const revues = Object.values(pages).map((p) => p.derniereRevue).sort();
  return {
    /** Jour de la revue la plus ancienne : les autres pages, revues plus tard, ont une échéance encore plus lointaine. */
    'à jour': aMidi(revues[0]),
    /** Cinq jours après l'échéance de la page revue le plus récemment : toutes ont dépassé la leur. */
    'en retard': aMidi(prochaineRevue(revues.at(-1)), 5),
  };
}

/** Les deux états d'une page de contenu, joués par l'horloge du navigateur (option `horloge` de newContext). */
export const ETATS_REVUE = etatsRevue(PAGES_REVUES);

/**
 * Jour des tests qui n'en choisissent pas : « à jour ». `CCC_ETAT_REVUE='en retard'` rejoue les mêmes tests
 * avec toutes les pages en retard.
 */
const ETAT_PAR_DEFAUT = process.env.CCC_ETAT_REVUE || 'à jour';
if (!(ETAT_PAR_DEFAUT in ETATS_REVUE)) throw new Error(`CCC_ETAT_REVUE : « ${ETAT_PAR_DEFAUT} » inconnu (${Object.keys(ETATS_REVUE).join(', ')})`);
export const HORLOGE_PAR_DEFAUT = ETATS_REVUE[ETAT_PAR_DEFAUT];

/**
 * Remplace Date par une horloge qui part de `depart` (ms) et avance normalement. Autonome : sérialisée dans la
 * page par addInitScript, et utilisée telle quelle par date-du-build.mjs.
 */
export function poserHorloge(depart) {
  const Reelle = globalThis.Date;
  const decalage = depart - Reelle.now();
  globalThis.Date = class Date extends Reelle {
    constructor(...args) { super(...(args.length ? args : [Reelle.now() + decalage])); }
    static now() { return Reelle.now() + decalage; }
  };
}

/** Chaque contexte du navigateur vit au jour `horloge` (ms ; HORLOGE_PAR_DEFAUT sinon), jamais au jour réel. */
export function fixerHorloge(browser) {
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async ({ horloge = HORLOGE_PAR_DEFAUT, ...options } = {}) => {
    const context = await newContext(options);
    await context.addInitScript(poserHorloge, horloge);
    return context;
  };
  return browser;
}
