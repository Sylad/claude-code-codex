// L85/t1 — WCAG 1.4.12 : la barre de l'en-tête cède au menu quand ses entrées ne tiennent pas.
// Avec les espacements de texte élargis (interligne 1,5, lettres 0,12 em, mots 0,16 em), la barre ne
// tenait plus dans 64rem (débordement de 76 px en français, 95 px en anglais à 1024 px : « Nouveautés »
// coupé, contrôle de langue hors champ). Le seuil 64rem de Navbar.vue reste ; au-delà, on MESURE la place
// réelle : logo + écart + largeur naturelle des entrées contre la place utile de la barre. La mesure est
// la même que la barre soit affichée ou non (liste posée un instant hors flux, invisible, sans peinture) :
// pas d'aller-retour entre barre et menu.
// L123 (revue UX de L85 du 02-12) — choix MONOTONE avec la largeur. Dès 80rem, les entrées prennent plus de
// retrait et l'icône de langue (« ample ») : avec les espacements élargis, la barre tenait de 1116 à 1279 px
// puis plus au-delà (menu sous 1116, barre, puis menu). On mesure donc les deux tenues : ample si elle tient,
// sinon « serrée » (retraits d'avant 80rem, sans icône, attribut data-serree sur la liste), sinon le menu. La
// tenue serrée a la même largeur à toute largeur de fenêtre et la place ne décroît pas quand la fenêtre
// s'élargit : une barre affichée l'est à toute largeur plus grande. La mesure se refait à chaque
// redimensionnement de l'EN-TÊTE (pleine fenêtre) : la barre, plafonnée à 72rem, ne change plus de taille
// au passage de 80rem et ne déclenchait rien (m5 : chargée à 1200 px puis élargie, débordement de 66 à 85 px).
// Tests : tests/l85-espacements-texte.e2e.test.mjs.
import { computed, onMounted, onUnmounted, ref } from "vue";

export type TenueBarre = "ample" | "serree" | "menu";

/** Largeur naturelle des entrées de la liste `ul`, du bord gauche de la première au bord droit de la dernière. */
function largeurNaturelle(ul: HTMLElement): number {
  const saved = ul.getAttribute("style");
  ul.style.cssText += ";display:flex;position:absolute;visibility:hidden;width:max-content;max-width:none";
  const items = ul.children;
  const largeur = items.length
    ? items[items.length - 1].getBoundingClientRect().right - items[0].getBoundingClientRect().left
    : 0;
  if (saved === null) ul.removeAttribute("style");
  else ul.setAttribute("style", saved);
  return largeur;
}

/** Largeur naturelle des entrées, tenue serrée (`data-serree`) ou non ; l'attribut est rendu tel quel. */
function largeurEn(ul: HTMLElement, serree: boolean): number {
  const avant = ul.getAttribute("data-serree");
  if (serree) ul.setAttribute("data-serree", "");
  else ul.removeAttribute("data-serree");
  const largeur = largeurNaturelle(ul);
  if (avant === null) ul.removeAttribute("data-serree");
  else ul.setAttribute("data-serree", avant);
  return largeur;
}

/**
 * Tenue de la barre `ul` à côté du logo dans `nav` : « ample » quand ses entrées tiennent à leur largeur
 * naturelle, « serree » quand elles ne tiennent qu'avec les retraits serrés, « menu » sinon.
 */
export function tenueBarre(nav: HTMLElement, logo: HTMLElement, ul: HTMLElement): TenueBarre {
  const cs = getComputedStyle(nav);
  // Place réelle : la largeur de la barre sans son retrait de gauche ; à droite, la barre peut entamer son
  // retrait (barre anglaise sur tablette, pointeur grossier : 9 px dans les 32 px) mais garde au moins
  // 16 px du bord, la marge exigée après le logo (tests/lib/mesure-barre.mjs).
  const utile = nav.clientWidth - parseFloat(cs.paddingLeft) - Math.min(parseFloat(cs.paddingRight), 16);
  const ecart = parseFloat(cs.columnGap) || 0;
  const marge = parseFloat(getComputedStyle(ul).marginLeft) || 0;
  const place = utile + 0.5 - logo.getBoundingClientRect().width - ecart - marge;
  if (largeurEn(ul, false) <= place) return "ample";
  if (largeurEn(ul, true) <= place) return "serree";
  return "menu";
}

/**
 * Appelle `rappel` à chaque changement de taille de l'en-tête `entete` (largeur de la fenêtre), de la barre
 * ou du logo (largeur de son texte : espacements, police), et une fois les polices chargées. Rend la
 * fonction qui arrête.
 */
export function suivreBarre(entete: HTMLElement, nav: HTMLElement, logo: HTMLElement, rappel: () => void): () => void {
  const observer = new ResizeObserver(() => rappel());
  observer.observe(entete);
  observer.observe(nav);
  observer.observe(logo);
  document.fonts?.ready.then(rappel);
  return () => observer.disconnect();
}

/**
 * Tenue de la barre d'un en-tête (Navbar.vue) : refs à poser sur l'en-tête, la barre `nav`, le logo et la
 * liste des entrées ; mesurée au montage puis à chaque redimensionnement. `auPassage(versMenu)` est appelé
 * quand on passe du menu à la barre (false) ou de la barre au menu (true).
 */
export function useTenueBarre(auPassage: (versMenu: boolean) => void) {
  const tenue = ref<TenueBarre>("ample");
  const enteteEl = ref<HTMLElement | null>(null);
  const navEl = ref<HTMLElement | null>(null);
  const logoEl = ref<HTMLElement | null>(null);
  const barEl = ref<HTMLElement | null>(null);
  const compact = computed(() => tenue.value === "menu");
  const serree = computed(() => tenue.value === "serree");
  function mesurer() {
    if (!navEl.value || !logoEl.value || !barEl.value) return;
    const t = tenueBarre(navEl.value, logoEl.value, barEl.value);
    if (t === tenue.value) return;
    const etaitMenu = compact.value;
    tenue.value = t;
    if (etaitMenu !== compact.value) auPassage(compact.value);
  }
  let arreter: (() => void) | null = null;
  onMounted(() => {
    mesurer();
    if (enteteEl.value && navEl.value && logoEl.value) arreter = suivreBarre(enteteEl.value, navEl.value, logoEl.value, mesurer);
  });
  onUnmounted(() => arreter?.());
  return { compact, serree, enteteEl, navEl, logoEl, barEl };
}
