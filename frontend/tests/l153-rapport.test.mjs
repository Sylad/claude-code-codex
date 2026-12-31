// L153 — le rapport porte ses relevés et sa proposition dans son bloc « releves », seul lu ici ; le texte reste libre.
// Vécu (relecture) : des phrases exigées au mot près rougissaient la porte sur un rapport juste (périodes redites,
// durée en secondes, « 3 » pour « trois », charge en code en ligne, branche ancienne retirée).
// Sources : docs/mesures/l153/etat.txt, main.txt (relevés du 31-12) et l151-apres.txt (copie de l151/apres.txt).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../../docs/mesures/l153/${f}`, import.meta.url), 'utf8');
const releve = (f, motif) => lire(f).match(motif)[0];
const BLOC = /^```releves\r?\n([\s\S]*?)^```$/m;
const champs = (texte) => texte.match(BLOC)?.[1].split(/\r?\n/) ?? [];
const reprend = (texte, ligne) => assert.ok(champs(texte).includes(ligne), `absent du bloc « releves » : ${ligne}`);
const porte = (texte, motif) => assert.ok(champs(texte).some((l) => motif.test(l)), `absent du bloc « releves » : ${motif}`);
const rapport = lire('rapport.md');

const controles = {
  'la charge est reprise telle que relevée, sur 1, 5 et 15 min': (texte) =>
    reprend(texte, releve('etat.txt', /^charge : .+$/m)),
  'la durée relevée par L151 est reprise avec sa charge de départ et de fin': (texte) =>
    reprend(texte, releve('l151-apres.txt', /^# Charge .+$/m)),
  // Vécu (relecture) : le rapport demandait de reporter L151, déjà dans main. main.txt : sortie de git log sur main.
  'L151 est situé par son commit relevé dans main': (texte) =>
    reprend(texte, releve('main.txt', /^[0-9a-f]{7,} .+fix\(L151\).+$/m)),
  'la proposition dit où et combien de fois mesurer, et comment réinscrire 1260 sans rien retirer': (texte) => {
    porte(texte, /^mesure proposée : machine \S+ ; passages [1-9]\d*$/);
    porte(texte, /^commande : .*playwright-core install .*--no-remove/);
  },
};
for (const [nom, controle] of Object.entries(controles)) test(nom, () => assert.doesNotThrow(() => controle(rapport)));

test('le texte autour du bloc se réécrit sans rougir la porte', () => {
  const reecrit = '# Réécrit\n\nCharge `0,17` sur 1 min ; 666 s ; 3 passages sur `dark-blue` ; `main`.\n\n'
    + rapport.match(BLOC)[0];
  for (const controle of Object.values(controles)) assert.doesNotThrow(() => controle(reecrit));
});

// L156, vécu (revue de L153, défaut 3) : le même rapport enregistré avec les fins de ligne Windows rougissait tout.
// Données : docs/mesures/l153/rapport.md, le vrai rapport, dont seules les fins de ligne changent.
test('le rapport enregistré en CRLF donne les mêmes champs qu’en LF, et un bloc vidé y reste refusé', () => {
  const lf = rapport.replace(/\r\n/g, '\n');
  const crlf = lf.replaceAll('\n', '\r\n');
  assert.ok(champs(lf).length > 0, 'bloc « releves » illisible en LF');
  assert.deepEqual(champs(crlf), champs(lf));
  const vide = crlf.replace(BLOC, '```releves\r\n```');
  for (const controle of Object.values(controles)) {
    controle(crlf);
    assert.throws(() => controle(vide), /absent du bloc/);
  }
});
