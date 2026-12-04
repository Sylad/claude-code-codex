/**
 * L126 — nombre d'étoiles d'un dépôt, écrit comme dans le texte de la page selon sa langue :
 * français « 41,8 k » (virgule décimale, espace insécable avant « k », comme les fiches écrivent
 * « 41,8 k étoiles »), anglais « 41.8k ». Au-dessous de 1 000, le nombre tel quel.
 * @param {number | undefined} n
 * @param {'fr' | 'en'} [langue]
 */
export function formatEtoiles(n, langue = 'fr') {
  if (!n) return '';
  if (n < 1000) return String(n);
  const k = (n / 1000).toFixed(1).replace(/\.0$/, '');
  return langue === 'en' ? `${k}k` : `${k.replace('.', ',')} k`;
}
