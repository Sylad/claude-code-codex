/**
 * L144 — le livre de bord repart : une entrée par semaine de W45 à W51.
 * Données réelles : les entrées publiées (src/data/livre-de-bord.ts) et le catalogue des outils
 * testés (src/data/tools-tested.ts). La semaine W52 n'a aucun fait dans les sources : pas d'entrée.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTRIES } from '../src/data/livre-de-bord.ts';
import { testedTools } from '../src/data/tools-tested.ts';
import { weekBounds, weekOf } from '../src/lib/livre-de-bord.ts';

const NOUVELLES = ['2026-W51', '2026-W50', '2026-W49', '2026-W48', '2026-W47', '2026-W46', '2026-W45'];
const RUBRIQUES = ['appris', 'fabrique', 'teste'];

/** Verdicts datés dans la semaine, relevés dans le catalogue : id de carte → verdict. */
const VERDICTS = {
  '2026-W45': { 'apple-design-skill': 'reject', 'emilkowalski-apple-design': 'adopt' },
  '2026-W46': {},
  '2026-W47': { kodza: 'reject-watchlist', 'cloudflare-security-audit': 'adopt' },
  '2026-W48': {
    ecc: 'reject-watchlist', unslop: 'skillify', impeccable: 'reject-watchlist', hallmark: 'skillify',
    'agent-browser': 'reject-watchlist', treg: 'reject', openjarvis: 'reject-watchlist',
  },
  '2026-W49': {
    superpowers: 'adopt', 'vercel-skills': 'adopt-conditionnel', 'vercel-ui': 'reject-watchlist',
    'vercel-agent-desktop': 'reject-watchlist', 'vercel-native': 'reject-hard',
    'elephant-goldfish-model': 'skillify', ponytail: 'skillify', 'claude-code-setup': 'reject',
    'revfactory-harness': 'reject-hard', skillspector: 'reject-watchlist',
  },
  '2026-W50': {},
  '2026-W51': { 'modern-web-guidance': 'reject-watchlist' },
};

const entree = (semaine) => {
  const e = ENTRIES.find((x) => x.semaine === semaine && !x.theme);
  assert.ok(e, `pas d'entrée pour ${semaine}`);
  return e;
};
const points = (e) => RUBRIQUES.flatMap((r) => e[r]);
const textes = (e) => [e.resume, ...points(e).flatMap((p) => [p.titre, p.texte, ...(p.liens ?? []).flatMap((l) => [l.label, l.href])])];

/** Ce qu'un lecteur extérieur ne doit pas voir, en plus du filtre du build. */
const INTERDITS = [
  ['identifiant de lot', /(?<![\p{L}\d])L\d{1,4}(?:\/t\d+)?(?![\p{L}\d])/u],
  ['identifiant de décision', /(?<![\p{L}\d])D-\d+/u],
  ['chemin Unix', /(?<![\p{L}\d:/.])\/(?:home|mnt|root|Users|tmp|var|etc|opt|srv)\b/u],
  ['lecteur Windows', /(?<![\p{L}\d])[A-Za-z]:[\\/](?!\/)/u],
  ['partage UNC', /(?<!\\)\\\\[\w.$-]+\\/u],
  ['projet privé', /maritime/iu],
  ['compte professionnel', /comptes? pro(?:fessionnels?)?(?!\p{L})|pro account/iu],
];
const interdit = (texte) => INTERDITS.filter(([, re]) => re.test(texte)).map(([nom]) => nom);

test('C1 : une entrée par semaine de W45 à W51, la plus récente en tête, aucune pour W52', () => {
  const semaines = ENTRIES.filter((e) => !e.theme).map((e) => e.semaine);
  assert.deepEqual(semaines, [...NOUVELLES, '2026-W44', '2026-W43']);
  assert.deepEqual(ENTRIES.slice(0, 7).map((e) => e.semaine), NOUVELLES);
});

test('C1 : la date de chaque entrée tombe dans sa semaine', () => {
  for (const s of NOUVELLES) assert.equal(weekOf(entree(s).date), s);
});

test('C2 : trois à sept points par entrée, les trois rubriques remplies', () => {
  for (const s of NOUVELLES) {
    const e = entree(s);
    const n = points(e).length;
    assert.ok(n >= 3 && n <= 7, `${s} : ${n} points`);
    for (const r of RUBRIQUES) assert.ok(e[r].length > 0, `${s} : ${r} vide`);
  }
});

test('C2, C5 : ni identifiant de lot, ni chemin, ni nom privé dans les champs publiés', () => {
  for (const s of NOUVELLES) for (const t of textes(entree(s))) assert.deepEqual(interdit(t), [], `${s} : ${t}`);
});

test('C5 : le contrôle voit les formes interdites et laisse passer les formes voisines', () => {
  for (const [texte, nom] of [
    ['corrigé dans L144.', 'identifiant de lot'], ['voir `L85/t2`', 'identifiant de lot'], ['selon D-128', 'identifiant de décision'],
    ['dans /home/x/projet', 'chemin Unix'], ['le fichier `/mnt/c/x`', 'chemin Unix'],
    ['sous C:\\Users\\x', 'lecteur Windows'], ['sous D:/projets', 'lecteur Windows'],
    ['sur \\\\serveur\\partage', 'partage UNC'], ['le compte professionnel', 'compte professionnel'], ['deux comptes pro.', 'compte professionnel'],
  ]) assert.deepEqual(interdit(texte), [nom], texte);
  for (const texte of ['https://github.com/Sylad/cadence', '/case-studies/ecc', 'WCAG 1.4.4', 'le compte progresse', 'Node 22', '20 h 42 : fin'])
    assert.deepEqual(interdit(texte), [], texte);
});

test('C4 : chaque verdict de la semaine mène à sa carte, et la carte dit ce verdict et cette date', () => {
  for (const s of NOUVELLES) {
    const liens = entree(s).teste.flatMap((p) => p.liens ?? []).map((l) => l.href);
    const ids = liens.filter((h) => h.startsWith('/case-studies#outil-')).map((h) => h.slice('/case-studies#outil-'.length));
    assert.deepEqual([...ids].sort(), Object.keys(VERDICTS[s]).sort(), s);
    const { from, to } = weekBounds(s);
    for (const [id, verdict] of Object.entries(VERDICTS[s])) {
      const carte = testedTools.find((t) => t.id === id);
      assert.ok(carte, `carte ${id} absente du catalogue`);
      assert.equal(carte.verdict, verdict, id);
      const dates = JSON.stringify(carte).match(/2026-\d\d-\d\d/g) ?? [];
      assert.ok(dates.some((d) => d >= from && d <= to), `${id} : aucune date dans ${s}`);
    }
  }
});

test('C4 : une semaine sans verdict le dit, comme W44', () => {
  for (const s of NOUVELLES) {
    const dit = entree(s).teste.some((p) => p.titre === 'Pas de nouveau verdict cette semaine');
    assert.equal(dit, Object.keys(VERDICTS[s]).length === 0, s);
  }
});
