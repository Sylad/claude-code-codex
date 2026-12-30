// L150 (revue du 30-12) — un `setupBrowser` sans Chromium, pour rejouer sous Node un test navigateur qui ne lit que
// l'horloge et le stockage d'une page. L'horloge est la vraie (`fixerHorloge`, comme `vueDuTest` d'e2e-dist.mjs) ;
// le reste est le strict nécessaire : contextes refermés à la fin du test, plus rien d'ouvert ensuite, un stockage
// par contexte. Une fonction « évaluée dans la page » est appelée ici même, le temps de l'appel (synchrone), avec
// les globales de la page : son `Date` est celui que le script d'initialisation a posé.
import { fixerHorloge } from './horloge.mjs';

const GLOBALES = ['Date', 'localStorage', 'document'];
/** Appelle `f(arg)` avec les globales de `monde`, y range ce que `f` leur a fait, puis remet celles de Node. */
function dansLaPage(monde, f, arg) {
  const avant = GLOBALES.map((g) => Object.getOwnPropertyDescriptor(globalThis, g));
  for (const g of GLOBALES) Object.defineProperty(globalThis, g, { value: monde[g], writable: true, configurable: true });
  try {
    return f(arg);
  } finally {
    GLOBALES.forEach((g, i) => {
      monde[g] = globalThis[g];
      if (avant[i]) Object.defineProperty(globalThis, g, avant[i]);
      else delete globalThis[g];
    });
  }
}

// Le jour « réel » d'une fausse page n'est ni celui de Node ni un jour de test (400 jours plus tard) : une page née
// sans l'horloge des tests se voit, même le jour d'une revue, où « à jour » est la date du jour (vécu le 30-12).
const SANS_HORLOGE = 400 * 86_400_000;
const Reelle = Date; // celle de Node : pendant un appel « dans la page », `Date` désigne celle de la page
class DateDePage extends Reelle {
  constructor(...args) { super(...(args.length ? args : [Reelle.now() + SANS_HORLOGE])); }
  static now() { return Reelle.now() + SANS_HORLOGE; }
}

function fauxContexte(fermer) {
  const scripts = [];
  const stockage = new Map();
  const pages = [];
  return {
    addInitScript: async (f, arg) => { scripts.push([f, arg]); },
    newPage: async () => {
      let ferme = false;
      const monde = {
        Date: DateDePage,
        localStorage: { getItem: (k) => stockage.get(k) ?? null, setItem: (k, v) => stockage.set(k, String(v)) },
        document: { cookie: '' },
      };
      const page = {
        goto: async () => { for (const [f, arg] of scripts) dansLaPage(monde, f, arg); },
        evaluate: async (f) => dansLaPage(monde, f),
        isClosed: () => ferme,
        fermer: () => { ferme = true; },
      };
      pages.push(page);
      return page;
    },
    close: async () => { pages.forEach((p) => p.fermer()); fermer(); },
  };
}

/**
 * Même contrat que `setupBrowser` d'e2e-dist.mjs : { browser, base }, contextes du test refermés à sa fin.
 * `fixer` : ce qui pose l'horloge des tests sur le navigateur (une identité = la panne « page sans horloge »).
 */
export async function setupBrowser(t, { fixer = fixerHorloge } = {}) {
  const ouverts = new Set();
  let fini = false;
  const browser = fixer({
    newContext: async () => {
      if (fini) throw new Error('test terminé : plus de contexte dans le navigateur partagé');
      const c = fauxContexte(() => ouverts.delete(c));
      ouverts.add(c);
      return c;
    },
    contexts: () => [...ouverts],
  });
  browser.newPage = async () => (await browser.newContext()).newPage();
  t.after(() => { fini = true; return Promise.all([...ouverts].map((c) => c.close())); });
  return { browser, base: 'https://faux.invalid' };
}
