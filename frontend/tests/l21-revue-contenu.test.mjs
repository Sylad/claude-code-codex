// L21 — veille et revue régulière du contenu : chaque page de contenu porte la date de sa
// dernière revue et son rythme ; une revue en retard se voit ; chaque actualité de la veille
// est datée et sourcée. Module pur : `src/lib/revue-contenu.mjs` et `src/data/veille-ecosysteme.mjs`.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAGES_REVUES, RYTHME_JOURS, etatRevue, jourParis, prochaineRevue, verifierRevues,
} from '../src/lib/revue-contenu.mjs';
import { actualites, verifierActualites } from '../src/data/veille-ecosysteme.mjs';
import { etatsRevue } from './lib/horloge.mjs';

// Jour de la dernière revue des données réelles : les gardes « dans le futur » se jugent à partir de lui (il avance à chaque revue).
const DERNIERE = Object.values(PAGES_REVUES).map((p) => p.derniereRevue).sort().at(-1);

const ATTENDUES = ['ecosystem', 'theory', 'learning', 'videos', 'outils'];

// Les gardes du build se jugent au bord des vraies dates du site : la revue et l'actualité les plus
// récentes (et non une date écrite ici, fausse à la revue suivante).
const plusRecente = (dates) => [...dates].sort().at(-1);
const ACTU_RECENTE = plusRecente(actualites.map((a) => a.date));

/** Instant où il est `heure` (HH:MM) à Paris le jour `jour`, en été comme en hiver. */
function aParis(jour, heure) {
  const instants = ['+01:00', '+02:00'].map((decalage) => new Date(`${jour}T${heure}:00${decalage}`));
  const heureParis = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' });
  const juste = instants.find((d) => heureParis.format(d) === heure);
  assert.ok(juste, `aucun décalage ne donne ${heure} à Paris le ${jour}`);
  return juste;
}
const veilleDe = (jour) => new Date(new Date(`${jour}T12:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10);

test('L21 — les cinq pages de contenu ont une revue datée et un rythme', () => {
  assert.deepEqual(Object.keys(PAGES_REVUES).sort(), [...ATTENDUES].sort());
  for (const [cle, p] of Object.entries(PAGES_REVUES)) {
    assert.match(p.derniereRevue, /^\d{4}-\d{2}-\d{2}$/, cle);
    assert.ok(p.chemin.startsWith('/'), cle);
    assert.ok(p.titre.trim(), cle);
    for (const x of p.perimes) {
      assert.ok(x.texte.trim() && x.source.href.startsWith('https://') && x.source.label.trim(), `${cle} : périmé sans source`);
      assert.match(x.releve, /^\d{4}-\d{2}-\d{2}$/);
    }
  }
  assert.ok(DERNIERE <= jourParis(new Date()), `revue datée du futur : ${DERNIERE}`);
  assert.equal(RYTHME_JOURS, 30);
  assert.doesNotThrow(() => verifierRevues(new Date(`${DERNIERE}T12:00:00Z`)));
});

test('L21 — prochaine revue = dernière + rythme, en jours calendaires', () => {
  assert.equal(prochaineRevue('2026-11-22'), '2026-12-22');
  assert.equal(prochaineRevue('2026-12-15'), '2027-01-14');
});

test('L21 — une revue en retard est signalée avec son nombre de jours', () => {
  const a = etatRevue('2026-11-22', new Date('2026-12-22T10:00:00Z'));
  assert.equal(a.enRetard, false);
  assert.equal(a.derniereLabel.replace(/\u00a0/g, ' '), '22 novembre 2026');
  assert.equal(a.prochaineLabel.replace(/\u00a0/g, ' '), '22 décembre 2026');
  const b = etatRevue('2026-11-22', new Date('2026-12-25T10:00:00Z'));
  assert.equal(b.enRetard, true);
  assert.equal(b.joursDeRetard, 3);
});

test('L21 — une date de revue dans le futur ou invalide est refusée', () => {
  assert.throws(() => verifierRevues(new Date(`${veilleDe(DERNIERE)}T12:00:00Z`)), /futur/);
  assert.throws(() => etatRevue('2026-02-30', new Date()), /invalide/);
});

test('L21 — aucune date de revue ni d’actualité n’est dans le futur, à l’horloge réelle', () => {
  assert.doesNotThrow(() => verifierRevues(new Date()));
  assert.doesNotThrow(() => verifierActualites(new Date()));
});

test('L21 — chaque actualité de la veille est datée, sourcée et rattachée à une page', () => {
  assert.ok(actualites.length >= 5);
  for (const a of actualites) {
    assert.match(a.date, /^\d{4}-\d{2}-\d{2}$/, a.titre);
    assert.ok(['publie', 'releve'].includes(a.nature), a.titre);
    assert.ok(a.source.href.startsWith('https://') && a.source.label.trim(), a.titre);
    assert.ok(a.titre.trim() && a.texte.trim(), a.titre);
    assert.ok(Object.keys(PAGES_REVUES).includes(a.page), `${a.titre} : page ${a.page}`);
  }
  // La plus récente en tête.
  const dates = actualites.map((a) => a.date);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.doesNotThrow(() => verifierActualites(new Date(`${ACTU_RECENTE}T12:00:00Z`)));
  assert.throws(() => verifierActualites(new Date(`${veilleDe(ACTU_RECENTE)}T12:00:00Z`)), /futur/);
});

test('L21 — les gardes de date comparent au jour de Paris, pas au jour UTC', () => {
  // Cas fixes : 0 h 30 à Paris le 22-11 = 23 h 30 UTC le 21-11 (hiver) ; 1 h 30 le 15-07 = 23 h 30 UTC le 14-07 (été).
  assert.equal(jourParis(new Date('2026-11-22T00:30:00+01:00')), '2026-11-22');
  assert.equal(jourParis(new Date('2026-11-21T23:30:00+01:00')), '2026-11-21');
  assert.equal(jourParis(new Date('2027-07-15T01:30:00+02:00')), '2027-07-15');
  // L'instant de Paris suit l'heure d'été et l'heure d'hiver.
  assert.equal(aParis('2026-11-22', '00:30').toISOString(), '2026-11-21T23:30:00.000Z');
  assert.equal(aParis('2027-07-15', '00:30').toISOString(), '2027-07-14T22:30:00.000Z');
  for (const [garde, jour] of [[verifierRevues, DERNIERE], [verifierActualites, ACTU_RECENTE]]) {
    // 0 h 30 à Paris le jour même : encore la veille en UTC, mais accepté.
    const minuitTrenteParis = aParis(jour, '00:30');
    assert.equal(minuitTrenteParis.toISOString().slice(0, 10), veilleDe(jour));
    assert.equal(jourParis(minuitTrenteParis), jour);
    assert.doesNotThrow(() => garde(minuitTrenteParis), garde.name);
    // 23 h 30 à Paris la veille : la date est encore dans le futur.
    const veille = aParis(veilleDe(jour), '23:30');
    assert.equal(jourParis(veille), veilleDe(jour));
    assert.throws(() => garde(veille), /futur/, garde.name);
  }
  // Le retard compte aussi en jours de Paris.
  assert.equal(etatRevue('2026-11-22', new Date('2026-12-23T00:30:00+01:00')).joursDeRetard, 1);
});

test('L145 — une seule page revue : « à jour » et « en retard » restent vrais pour toutes les pages', () => {
  for (const cle of Object.keys(PAGES_REVUES)) {
    for (const derniereRevue of ['2026-12-30', '2027-06-15']) {
      const pages = { ...PAGES_REVUES, [cle]: { ...PAGES_REVUES[cle], derniereRevue } };
      const etats = etatsRevue(pages);
      for (const [autre, p] of Object.entries(pages)) {
        const ou = `${cle} revue le ${derniereRevue}, page ${autre}`;
        assert.equal(etatRevue(p.derniereRevue, new Date(etats['à jour'])).enRetard, false, `${ou} : en retard à l'horloge « à jour »`);
        assert.equal(etatRevue(p.derniereRevue, new Date(etats['en retard'])).enRetard, true, `${ou} : à jour à l'horloge « en retard »`);
      }
    }
  }
});
