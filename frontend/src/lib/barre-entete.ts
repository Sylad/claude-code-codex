// L85/t1 — WCAG 1.4.12 : la barre de l'en-tête cède au menu quand ses entrées ne tiennent pas.
// Avec les espacements de texte élargis (interligne 1,5, lettres 0,12 em, mots 0,16 em), la barre ne
// tenait plus dans 64rem (débordement de 76 px en français, 95 px en anglais à 1024 px : « Nouveautés »
// coupé, contrôle de langue hors champ). Le seuil 64rem de Navbar.vue reste ; au-delà, on MESURE la place
// réelle : logo + écart + largeur naturelle des entrées contre la place utile de la barre. La mesure est
// la même que la barre soit affichée ou non (liste posée un instant hors flux, invisible, sans peinture) :
// pas d'aller-retour entre barre et menu. Avec les espacements élargis, la barre ne tient à aucune largeur
// (en-tête plafonné à 72rem) : le menu reste alors affiché, même sur grand écran.
// Tests : tests/l85-espacements-texte.e2e.test.mjs.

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

/** Vrai quand les entrées de la barre `ul`, à leur largeur naturelle, ne tiennent pas à côté du logo dans `nav`. */
export function barreDeborde(nav: HTMLElement, logo: HTMLElement, ul: HTMLElement): boolean {
  const cs = getComputedStyle(nav);
  // Place réelle : la largeur de la barre sans son retrait de gauche ; à droite, la barre peut entamer son
  // retrait (barre anglaise sur tablette, pointeur grossier : 9 px dans les 32 px) mais garde au moins
  // 16 px du bord, la marge exigée après le logo (tests/lib/mesure-barre.mjs).
  const utile = nav.clientWidth - parseFloat(cs.paddingLeft) - Math.min(parseFloat(cs.paddingRight), 16);
  const ecart = parseFloat(cs.columnGap) || 0;
  const marge = parseFloat(getComputedStyle(ul).marginLeft) || 0;
  return logo.getBoundingClientRect().width + ecart + marge + largeurNaturelle(ul) > utile + 0.5;
}

/**
 * Appelle `rappel` à chaque changement de taille de la barre (largeur de la fenêtre) ou du logo (largeur
 * de son texte : espacements, police), et une fois les polices chargées. Rend la fonction qui arrête.
 */
export function suivreBarre(nav: HTMLElement, logo: HTMLElement, rappel: () => void): () => void {
  const observer = new ResizeObserver(() => rappel());
  observer.observe(nav);
  observer.observe(logo);
  document.fonts?.ready.then(rappel);
  return () => observer.disconnect();
}
