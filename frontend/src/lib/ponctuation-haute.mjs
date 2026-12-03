/**
 * L92 — typographie française : un signe de ponctuation haute (« : ; ? ! ») ne passe jamais seul en tête de
 * ligne (revue UX de L88 r4, m-g : 406 cas en local, 516 en prod, dès 100 % à 390 px). Le texte du site est
 * écrit avec une espace ordinaire devant ces signes ; le navigateur peut couper la ligne sur elle.
 *
 * Une seule transformation, appliquée à la construction à TOUT le HTML rendu (src/middleware.ts), comme
 * L87 pour les dates : la suite d'espaces ordinaires qui précède le signe devient une insécable — U+00A0
 * devant « : », fine insécable U+202F devant « ; ? ! » (usage de l'Imprimerie nationale).
 *
 * Laissés tels quels :
 *   - le contenu des <script>, <style>, commentaires, <pre>, <code>, <kbd>, <samp> et <textarea> : une
 *     commande ou un extrait de code se copie tel qu'il est écrit (« a ? b : c », « cmd ; autre ») ;
 *   - une espace en tête de texte après une balise qui n'est pas une fin d'élément en ligne (« <td> ? ») :
 *     en début de bloc, une espace ordinaire disparaît, une insécable s'afficherait ;
 *   - les noms de balises et d'attributs. Les valeurs d'attributs sont traitées comme le texte : les
 *     propriétés d'un îlot Vue (astro-island props) portent ainsi la même insécable que son rendu serveur,
 *     sans écart d'hydratation (Vue remettrait sinon le texte de ses propriétés).
 * Module pur en .mjs, importable tel quel par node --test (tests/l92-ponctuation-haute.test.mjs).
 */
const NBSP = '\u00A0';
const FINE = '\u202F';

/** Espaces ordinaires devant un signe, précédées d'autre chose qu'une espace (ou du début du texte). */
const AVANT_SIGNE = /([^\s]|^)[ \t\r\n]+(?=[:;?!])/g;

/** Dans un texte : « Pourquoi ? » → « Pourquoi ? ». `enTete` : le texte peut-il commencer par l'insécable ? */
export function lierPonctuationHaute(text, enTete = true) {
  return text.replace(AVANT_SIGNE, (tout, avant, decalage) => {
    if (avant === '' && !enTete) return tout;
    const signe = text[decalage + tout.length];
    return `${avant}${signe === ':' ? NBSP : FINE}`;
  });
}

/** Parties du HTML laissées telles quelles. */
const INTACT = /<(script|style|pre|code|kbd|samp|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi;
/**
 * Dans les propriétés d'un îlot (JSON échappé pour HTML), la source d'un schéma Mermaid (propriété
 * `definition` de MermaidDiagram.vue) : une syntaxe, que Mermaid lit et que la page montre telle quelle dans
 * un <pre> si le dessin échoue. Elle reste intacte, comme un <pre>.
 */
const SOURCE_SCHEMA = /&quot;definition&quot;:\[0,&quot;(?:\\.|(?!&quot;)[^\\])*&quot;\]/g;

function lierProps(valeur) {
  let out = '';
  let fin = 0;
  for (const m of valeur.matchAll(SOURCE_SCHEMA)) {
    out += lierPonctuationHaute(valeur.slice(fin, m.index)) + m[0];
    fin = m.index + m[0].length;
  }
  return out + lierPonctuationHaute(valeur.slice(fin));
}

/** Une balise : ses valeurs d'attributs entre guillemets traitées comme du texte, `props` à part. */
function lierBalise(balise) {
  return balise.replace(/"[^"]*"|'[^']*'/g, (valeur, i) => {
    const avant = balise.slice(0, i).trimEnd();
    if (!avant.endsWith('=')) return valeur;
    return /\sprops$/i.test(avant.slice(0, -1).trimEnd()) ? lierProps(valeur) : lierPonctuationHaute(valeur);
  });
}

/** Indice du « > » qui ferme la balise ouverte en `debut` (une valeur entre guillemets peut contenir « > »). */
function finDeBalise(html, debut) {
  let guillemet = '';
  for (let j = debut + 1; j < html.length; j++) {
    const c = html[j];
    if (guillemet) guillemet = c === guillemet ? '' : guillemet;
    else if (c === '"' || c === "'") guillemet = c;
    else if (c === '>') return j;
  }
  return html.length - 1;
}

/**
 * Éléments en ligne : après leur fin (ou un <wbr>), une espace en tête du texte qui suit est une espace entre
 * deux mots d'une même ligne ; après toute autre balise (ouverture, fin de bloc, <br>), elle peut ouvrir une ligne.
 */
const EN_LIGNE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'code', 'data', 'dfn', 'em', 'i', 'kbd', 'mark', 'q', 's',
  'samp', 'small', 'span', 'strong', 'sub', 'sup', 'time', 'u', 'var']);
function finEnLigne(balise) {
  const m = /^<(\/?)([a-z][a-z0-9]*)/i.exec(balise);
  if (!m) return false;
  const nom = m[2].toLowerCase();
  return nom === 'wbr' || (m[1] === '/' && EN_LIGNE.has(nom));
}

function traiterHors(html, enTeteInitial) {
  let out = '';
  let fin = 0;
  let enTete = enTeteInitial;
  let i = html.indexOf('<');
  while (i >= 0) {
    // « <!DOCTYPE », « < » d'un texte (échappé par Astro, sauf erreur) : pas une balise.
    const j = /[a-z/]/i.test(html[i + 1] ?? '') ? finDeBalise(html, i) : -1;
    if (j > 0) {
      const balise = html.slice(i, j + 1);
      out += lierPonctuationHaute(html.slice(fin, i), enTete) + lierBalise(balise);
      fin = j + 1;
      enTete = finEnLigne(balise);
    }
    i = html.indexOf('<', Math.max(i, j) + 1);
  }
  return out + lierPonctuationHaute(html.slice(fin), enTete);
}

/**
 * Dans une page HTML : lierPonctuationHaute dans le texte et les valeurs d'attributs, sauf dans les
 * parties INTACT. Une partie intacte en ligne (<code>, <kbd>, <samp>) est une fin d'élément en ligne : le
 * signe qui la suit se lie à elle (« <code>npm test</code> : »).
 * @param {string} html @returns {string}
 */
export function lierPonctuationHauteHtml(html) {
  let out = '';
  let fin = 0;
  let enTete = false;
  for (const m of html.matchAll(INTACT)) {
    out += traiterHors(html.slice(fin, m.index), enTete) + m[0];
    fin = m.index + m[0].length;
    enTete = /^(?:code|kbd|samp)$/i.test(m[1] ?? '');
  }
  return out + traiterHors(html.slice(fin), enTete);
}
