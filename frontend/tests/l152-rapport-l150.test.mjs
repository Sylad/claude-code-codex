// L152 (revue de L150, défaut 1) — le rapport de L150 dit de la cible des 5 min ce que disent ses passages bruts.
// Vécu : il écartait la fusion, la lecture de fichier et les largeurs car « la cible était atteinte sans cela »,
// alors que trois des cinq passages du code final la dépassaient. Source : docs/mesures/l150/passages.txt (relevé réel).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../docs/mesures/l150/${f}`, import.meta.url), 'utf8');
const rapport = lire('rapport.md');
const CIBLE = 300; // secondes : « Cible (moins de 5 min) »

/** Durée totale de chaque passage qui l'a notée (`avant` n'a que ses heures de début et de fin). */
const totaux = lire('passages.txt').split(/^== /m).slice(1).flatMap((bloc) => {
  const total = bloc.match(/ total ([\d.]+) s /);
  return total ? [{ nom: bloc.split('\n')[0].trim(), s: Number(total[1]) }] : [];
});
const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit'];
const compte = (passages) => ({
  tenus: NOMBRES[passages.filter((p) => p.s < CIBLE).length],
  manques: NOMBRES[passages.filter((p) => p.s >= CIBLE).length],
  tous: NOMBRES[passages.length],
});
/** Le paragraphe qui commence par `debut`, sur une ligne. */
const paragraphe = (debut) => rapport.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).find((p) => p.startsWith(debut)) ?? '';

test('le tableau des durées reprend chaque passage du relevé', () => {
  assert.equal(totaux.length, 8);
  for (const { nom, s } of totaux) {
    assert.ok(rapport.includes(`| \`${nom}\` | ${s.toFixed(1).replace('.', ',')} s |`), `${nom} : ${s} s`);
  }
});

test('la cible : passages tenus et manqués comptés sur le relevé', () => {
  const c = compte(totaux);
  assert.ok(paragraphe('**Cible (moins de 5 min)**').startsWith(
    `**Cible (moins de 5 min)** : tenue à ${c.tenus} passages sur ${c.tous} (247 à 296 s), manquée à ${c.manques} `));
});

test('les pistes écartées ne le sont pas au nom d\'une cible atteinte : le code final la manque', () => {
  const fin = compte(totaux.filter((p) => p.nom.startsWith('fin')));
  assert.equal(paragraphe('Rien d\'autre n\'a été réduit'),
    'Rien d\'autre n\'a été réduit : **aucun test retiré, aucune largeur retirée, aucun test fusionné ni déplacé vers une '
    + 'lecture de fichier**. Ce n\'est pas que la cible soit atteinte sans cela : avec le code final (`fin1` à `fin5`), elle '
    + `est manquée à ${fin.manques} passages sur ${fin.tous}. Ces pistes restent ouvertes ; leur gain n'a pas été mesuré.`);
});
