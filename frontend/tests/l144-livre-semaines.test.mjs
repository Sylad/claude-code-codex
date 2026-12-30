/**
 * L144 — le livre de bord repart : une entrée par semaine de W45 à W51.
 * Données réelles : les entrées publiées (src/data/livre-de-bord.ts) et le catalogue des outils
 * testés (src/data/tools-tested.ts). La semaine W52 n'a aucun fait dans les sources : pas d'entrée.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ENTRIES, SEMAINES_SANS_FAIT } from '../src/data/livre-de-bord.ts';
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
  ['identifiant de lot', /(?<![\p{L}\d])(?:L\d{2,4}(?:\/t\d+)?|L\d\/t\d+)(?![\p{L}\d])/iu],
  ['identifiant de décision', /(?<![\p{L}\d])D-?\d{2,}(?!\p{L})/u],
  ['chemin Unix', /(?:(?<![\p{L}\d/.])|file:\/\/)\/(?:home|mnt|root|Users|Volumes|usr|tmp|var|etc|opt|srv)\//u],
  ['lecteur Windows', /(?<![\p{L}\d])[A-Za-z]:[\\/](?!\/)/u],
  ['partage UNC', /(?<!\\)\\\\[\w.$-]+\\|(?<![:/\w])\/\/[\w.$-]+\/\w/u],
  ['projet privé', /maritime/iu],
  ['compte professionnel', /comptes?\s+(?:\S+\s+)?pro(?:fessionnels?)?(?!\p{L})|pro account/iu],
];
// Un chemin absolu sous une racine quelconque (« /data perso/projets/site ») : au moins deux barres, et un premier
// segment qui n'est pas une rubrique du site. Les rubriques viennent du vrai dossier des pages (src/pages).
const RUBRIQUES_DU_SITE = new Set(readdirSync(new URL('../src/pages', import.meta.url)).map((f) => f.replace(/\.astro$/, '')));
const CHEMIN_ABSOLU = /(?<![\p{L}\d/.:\\<])\/([\p{L}\d_][\p{L}\d_. -]{0,40}?)\/(?=[\p{L}\d_.])/gu;
const cheminHorsSite = (texte) => [...texte.matchAll(CHEMIN_ABSOLU)].some((m) => !RUBRIQUES_DU_SITE.has(m[1].trim()));
const interdit = (texte) =>
  INTERDITS.filter(([nom, re]) => re.test(texte) || (nom === 'chemin Unix' && cheminHorsSite(texte))).map(([nom]) => nom);

test('C1 : une entrée par semaine de W45 à W51, la plus récente en tête, aucune pour W52', () => {
  const semaines = ENTRIES.filter((e) => !e.theme).map((e) => e.semaine);
  // Seule la plage du lot est figée : une semaine ajoutée plus tard en tête ne change rien ici.
  // L'ordre et l'absence de trou sur tout le livre sont tenus par R6 (tests/livre-de-bord.test.mjs).
  assert.deepEqual(semaines.filter((s) => s >= NOUVELLES.at(-1) && s <= NOUVELLES[0]), NOUVELLES);
  assert.ok(!semaines.includes('2026-W52'), 'W52 a une entrée');
  assert.ok(SEMAINES_SANS_FAIT.includes('2026-W52'), 'W52 n’est pas déclarée sans fait');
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
    ['corrigé dans L144.', 'identifiant de lot'], ['selon l144', 'identifiant de lot'], ['selon D128', 'identifiant de décision'],
    ['file:///home/x', 'chemin Unix'], ['chemin:/home/x', 'chemin Unix'], ['`/usr/local/bin`', 'chemin Unix'], ['/Volumes/x', 'chemin Unix'],
    ['sur //srv/part', 'partage UNC'], ['`\\\\srv\\part`', 'partage UNC'], ['le compte Claude professionnel', 'compte professionnel'], ['le compte\u00a0pro', 'compte professionnel'],
    ['voir `L85/t2`', 'identifiant de lot'], ['selon D-128', 'identifiant de décision'],
    ['dans /home/x/projet', 'chemin Unix'], ['le fichier `/mnt/c/x`', 'chemin Unix'],
    ['sous C:\\Users\\x', 'lecteur Windows'], ['sous D:/projets', 'lecteur Windows'],
    ['sur \\\\serveur\\partage', 'partage UNC'], ['le compte professionnel', 'compte professionnel'], ['deux comptes pro.', 'compte professionnel'],
    ['dans /data perso/projets/site', 'chemin Unix'], ['le dossier `/workspace/site/src`', 'chemin Unix'], ['sous /srv2/dev/x', 'chemin Unix'], ['/media/disque/x', 'chemin Unix'],
  ]) assert.deepEqual(interdit(texte), [nom], texte);
  for (const texte of ['https://github.com/Sylad/cadence', '/case-studies/ecc', '/case-studies/cadence/', '/en/case-studies/cadence/', '/livre-de-bord/', 'https://github.com/Sylad/cadence/blob/main/docs/salle.md', 'largeurs 390 / 1440 / 1920', 'WCAG 1.4.4', 'le cache L1', 'Le compte rendu progresse', 'la 3.2.0 et/ou la 3.2.1', 'le compte progresse', 'Node 22', '20 h 42 : fin'])
    assert.deepEqual(interdit(texte), [], texte);
});

/** Dates d'une description, sans celles d'un push ou d'une création de dépôt. */
const datesDeBanc = (texte) =>
  [...texte.matchAll(/(push le |créé le )?(2026-\d\d-\d\d)/g)].filter((m) => !m[1]).map((m) => m[2]);

test('C4 : la date d’un dernier push n’est pas une date de banc', () => {
  assert.deepEqual(datesDeBanc('Testé 2026-12-02 (MIT, dernier push le 2026-11-22, créé le 2026-10-29).'), ['2026-12-02']);
  assert.deepEqual(datesDeBanc('Veille du 2026-12-30 : développement repris (push le 2026-11-24).'), ['2026-12-30']);
});

test('C4 : la table des verdicts est exactement celle du catalogue, ni oubli ni ajout', () => {
  for (const s of NOUVELLES) {
    const { from, to } = weekBounds(s);
    const attendus = testedTools
      .filter((t) => datesDeBanc(t.description).some((d) => d >= from && d <= to))
      .map((t) => [t.id, t.verdict]);
    assert.deepEqual(VERDICTS[s], Object.fromEntries(attendus), s);
  }
});

test('C4 : chaque verdict de la semaine a son lien vers sa carte, et aucun autre', () => {
  for (const s of NOUVELLES) {
    const liens = entree(s).teste.flatMap((p) => p.liens ?? []).map((l) => l.href);
    const ids = liens.filter((h) => h.startsWith('/case-studies#outil-')).map((h) => h.slice('/case-studies#outil-'.length));
    assert.deepEqual([...ids].sort(), Object.keys(VERDICTS[s]).sort(), s);
  }
});

test('C3 : un nombre cité dans un verdict figure sur l’une des cartes liées', () => {
  // Écrits autrement sur la carte : « 21 k », « 210 k », « 5,4 k » ; « 60 % » y est « +60 % ».
  const enMilliers = (n) => (/000$|400$/.test(n) ? String(Number(n) / 1000).replace('.', ',') : n);
  for (const s of NOUVELLES) for (const p of entree(s).teste) {
    const ids = (p.liens ?? []).map((l) => l.href.split('#outil-')[1]).filter(Boolean);
    if (ids.length === 0) continue;
    const cartes = ids.map((id) => testedTools.find((t) => t.id === id).description).join(' ').replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, '$1');
    const nombres = p.texte.replace(/(\d) (?=\d{3}\b)/g, '$1').match(/\d+(?:,\d+)?/g) ?? [];
    for (const n of nombres) assert.ok([n, enMilliers(n)].some((x) => new RegExp(`(?<![\\d,])${x}(?!\\d|,\\d)`).test(cartes)), `${s}, « ${p.titre} » : ${n} absent des cartes`);
  }
});

test('C3 : les phrases corrigées à la relecture ne disent pas plus que leur source', () => {
  const texte = (s) => points(entree(s)).map((p) => p.texte).join('\n');
  assert.doesNotMatch(texte('2026-W51'), /Encore faut-il voir|Sur nos deux tâches|fonctions récentes du Web|bonnes pratiques suivies/);
  assert.doesNotMatch(texte('2026-W49'), /travail suivant|n'a pas pu être vérifié/);
  // Seconde relecture : des phrases qui généralisaient au-delà de la version citée.
  assert.doesNotMatch(texte('2026-W51'), /Tous les appels|Node ne garde que 1 Mio|les compte\.|le texte de chacune|presque chaque revue/);
  assert.doesNotMatch(texte('2026-W50'), /sans rien envoyer sur le réseau|Chaque mouvement|Chaque nouvelle revue/);
  assert.doesNotMatch(texte('2026-W49'), /retire maintenant un tel verrou/);
  // Troisième relecture : l'état de la version citée, pas celui d'une étape corrigée dans la même version.
  const tout = (s) => points(entree(s)).map((p) => `${p.titre}\n${p.texte}`).join('\n');
  assert.doesNotMatch(tout('2026-W51'), /ne protègent plus|s'était arrêté pour demander|dans deux dossiers/);
  assert.doesNotMatch(tout('2026-W50'), /l'outil de test de Node/);
  assert.doesNotMatch(tout('2026-W49'), /ont attendu 29 minutes/);
  assert.doesNotMatch(tout('2026-W48'), /compare au commit d'avant l'envoi|que sa demande ne nomme pas|lui fait signaler aussi/);
  assert.doesNotMatch(tout('2026-W46'), /le paquet n'était pas essayé|plus grand écart/);
  assert.match(tout('2026-W48'), /dernier commit de la branche dont les tests ont réussi/);
  assert.match(tout('2026-W46'), /médiane/);
  assert.match(tout('2026-W46'), /[Ss]ept des dix/);
  assert.match(texte('2026-W51'), /attendent une réponse ou un quota/);
  assert.match(texte('2026-W50'), /par ssh, par un fichier ou par une commande/);
  assert.match(texte('2026-W49'), /sous Linux[^.]*\.[^.]*macOS/);
});

test('C7 : la Nouveauté annonce le vrai nombre de points par entrée', () => {
  const MOTS = { 3: 'trois', 4: 'quatre', 5: 'cinq', 6: 'six', 7: 'sept' };
  const n = NOUVELLES.map((s) => points(entree(s)).length);
  const attendu = `${MOTS[Math.min(...n)]} ou ${MOTS[Math.max(...n)]} points chacune`;
  const lire = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  const slug = '2026-12-30-livre-de-bord-sept-semaines-de-plus-de-novembre-a-decembre';
  assert.ok(lire(`../../docs/nouveautes/${slug}.md`).includes(attendu), attendu);
  const e = JSON.parse(lire('../public/nouveautes-data/nouveautes.json')).entries.find((x) => x.slug === slug);
  assert.ok(e.html.includes(attendu), attendu);
});

test('C4 : une semaine sans verdict le dit, comme W44', () => {
  for (const s of NOUVELLES) {
    const dit = entree(s).teste.some((p) => p.titre === 'Pas de nouveau verdict cette semaine');
    assert.equal(dit, Object.keys(VERDICTS[s]).length === 0, s);
  }
});
