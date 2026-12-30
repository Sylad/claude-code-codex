/**
 * Jour calendaire à Paris d'un instant, YYYY-MM-DD. Module à part (L145) : servi aussi dans le navigateur
 * (src/lib/retard-revue.mjs), sans y embarquer le contenu des revues.
 */
const FORMAT_JOUR_PARIS = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit',
});

/**
 * Les dates de revue et d'actualité sont des jours de Paris : un build à 0 h 30 heure de Paris le jour de la
 * revue doit les accepter.
 * @param {Date} d
 */
export const jourParis = (d) => FORMAT_JOUR_PARIS.format(d);
