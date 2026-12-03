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
 *   - les noms de balises et d'attributs, et les valeurs des attributs d'URL (href, src, srcset, action…) :
 *     une insécable y changerait la cible (« Plan : étape.png » → %C2%A0 au lieu de %20, L132) ;
 *   - dans les propriétés d'un îlot, les valeurs copiables ou lues par une machine : source d'un schéma
 *     Mermaid (`definition`), commande copiée par le bouton « copier » d'EcosystemCatalog (`install`, L132).
 * Les autres valeurs d'attributs sont traitées comme le texte : les propriétés d'un îlot Vue (astro-island
 * props) portent ainsi la même insécable que son rendu serveur, sans écart d'hydratation.
 * Un <code> (<pre>, <kbd>, <samp>) imbriqué ne ferme pas la partie protégée : elle va jusqu'à la fin de
 * l'élément qui l'a ouverte. Un commentaire HTML est transparent : « Pourquoi<!-- x --> ? » se lie (L132).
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

/**
 * Dans les propriétés d'un îlot (JSON échappé pour HTML), les valeurs à garder telles quelles :
 *   - `definition` (MermaidDiagram.vue) : une syntaxe, que Mermaid lit et que la page montre telle quelle
 *     dans un <pre> si le dessin échoue ;
 *   - `install` (EcosystemCatalog.vue) : la commande que le bouton « copier » met dans le presse-papiers
 *     (« npm install -g x ; claude --version » collerait sinon une insécable au nom du paquet).
 */
const VALEUR_INTACTE = /&quot;(?:definition|install)&quot;:\[0,&quot;(?:\\.|(?!&quot;)[^\\])*&quot;\]/g;

function lierProps(valeur) {
  let out = '';
  let fin = 0;
  for (const m of valeur.matchAll(VALEUR_INTACTE)) {
    out += lierPonctuationHaute(valeur.slice(fin, m.index)) + m[0];
    fin = m.index + m[0].length;
  }
  return out + lierPonctuationHaute(valeur.slice(fin));
}

/** Attributs dont la valeur est une URL ou une liste d'URL : jamais modifiés. */
const ATTRIBUT_URL = /^(?:href|src|srcset|action|formaction|poster|cite|data|background|xlink:href|ping)$/i;

/** Une balise : ses valeurs d'attributs entre guillemets traitées comme du texte, `props` à part, URL intactes. */
function lierBalise(balise) {
  return balise.replace(/"[^"]*"|'[^']*'/g, (valeur, i) => {
    const avant = balise.slice(0, i).trimEnd();
    if (!avant.endsWith('=')) return valeur;
    const nom = avant.slice(0, -1).trimEnd().split(/\s/).pop();
    if (ATTRIBUT_URL.test(nom)) return valeur;
    return /^props$/i.test(nom) ? lierProps(valeur) : lierPonctuationHaute(valeur);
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

/** Le texte et les balises hors parties intactes ; rend aussi l'état `enTete` à la fin du morceau. */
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
      const texte = html.slice(fin, i);
      out += lierPonctuationHaute(texte, enTete) + lierBalise(balise);
      fin = j + 1;
      enTete = finEnLigne(balise);
    }
    i = html.indexOf('<', Math.max(i, j) + 1);
  }
  const reste = html.slice(fin);
  // Un texte non vide en fin de morceau : ce qui suit (après un commentaire) continue sa ligne.
  return { out: out + lierPonctuationHaute(reste, enTete), enTete: /\S$/.test(reste) ? true : enTete };
}

/** Éléments dont le contenu reste tel quel. Les quatre premiers peuvent s'imbriquer (<pre><code>…). */
const IMBRICABLES = new Set(['pre', 'code', 'kbd', 'samp']);
const OUVRE_INTACT = /<(script|style|pre|code|kbd|samp|textarea)\b[^>]*>|<!--/gi;

/**
 * Parties intactes du HTML, dans l'ordre : { debut, fin, nom } (nom vide pour un commentaire). Un élément
 * imbricable va jusqu'à SA fermeture (les ouvertures et fermetures du même nom sont comptées) ; un <script>,
 * <style> ou <textarea> (texte brut) jusqu'à la première fermeture.
 */
function* partiesIntactes(html) {
  OUVRE_INTACT.lastIndex = 0;
  let m;
  while ((m = OUVRE_INTACT.exec(html))) {
    const debut = m.index;
    let fin;
    let nom = '';
    if (m[0] === '<!--') {
      const k = html.indexOf('-->', debut + 4);
      fin = k < 0 ? html.length : k + 3;
    } else {
      nom = m[1].toLowerCase();
      fin = finIntacte(html, nom, debut + m[0].length);
    }
    yield { debut, fin, nom };
    OUVRE_INTACT.lastIndex = fin;
  }
}

function finIntacte(html, nom, depuis) {
  const balise = new RegExp(IMBRICABLES.has(nom) ? `<(/?)${nom}\\b[^>]*>` : `<(/)${nom}\\s*>`, 'gi');
  balise.lastIndex = depuis;
  let profondeur = 1;
  let m;
  while ((m = balise.exec(html))) {
    profondeur += m[1] ? -1 : 1;
    if (profondeur === 0) return m.index + m[0].length;
  }
  return html.length;
}

/**
 * Dans une page HTML : lierPonctuationHaute dans le texte et les valeurs d'attributs, sauf dans les
 * parties intactes. Une partie intacte en ligne (<code>, <kbd>, <samp>) est une fin d'élément en ligne : le
 * signe qui la suit se lie à elle (« <code>npm test</code> : »). Un commentaire ne change rien à ce qui
 * précède : « Pourquoi<!-- repère --> ? » se lie comme « Pourquoi ? ».
 * @param {string} html @returns {string}
 */
export function lierPonctuationHauteHtml(html) {
  let out = '';
  let fin = 0;
  let enTete = false;
  for (const p of partiesIntactes(html)) {
    const r = traiterHors(html.slice(fin, p.debut), enTete);
    out += r.out + html.slice(p.debut, p.fin);
    fin = p.fin;
    if (p.nom === '') enTete = r.enTete;
    else enTete = /^(?:code|kbd|samp)$/.test(p.nom);
  }
  return out + traiterHors(html.slice(fin), enTete).out;
}
