# L150 — une porte de tests plus courte

Mesures du 30-12-2026, machine `dark-blue` (12 cœurs), Node 22.23.5, 11 fichiers de tests en parallèle avant comme
après (réglage par défaut de `node --test`). La machine est partagée : la charge est notée à côté de chaque durée.
Données brutes : `passages.txt` (durée, charge, mémoire, verdict de chaque passage) et `fichiers.json` (secondes par
fichier et par passage), dans ce dossier.

## Durée de la porte (build et tests)

| Passage | Total | Charge avant → après | Verdict |
|---|---:|---|---|
| `avant` | ≈ 399 s (build 4,5 s + tests 394,5 s) | 15,69 → 11,49 (22,43 sur 5 min) | 1356 passés, 0 échec, 1 sauté |
| `apres1` | 273,8 s | 17,29 → 29,07 | 0 échec |
| `apres2` | 247,2 s | 14,99 → 42,51 | 1 échec : l7-t1 (ci-dessous) |
| `apres3` | 269,3 s | 42,51 → 52,75 | 1367 passés, 0 échec, 1 sauté |
| `fin1` | 418,8 s | 19,37 → 63,11 | 1 échec : plan-path (ci-dessous) |
| `fin2` | 390,9 s | 63,11 → 51,35 | 1 échec : plan-path (ci-dessous) |
| `fin3` | 278,9 s | 12,78 → 51,58 | 1 échec : l130 (ci-dessous) |
| `fin4` | 295,7 s | 51,58 → 48,51 | 1372 passés, 0 échec, 1 sauté |
| `fin5` | 340,5 s | 15,81 → 57,28 | 1373 passés, 0 échec, 1 sauté |

**Cible (moins de 5 min)** : tenue à cinq passages sur huit (247 à 296 s), manquée à trois (340, 391 et 419 s), contre
399 s au seul passage « avant ». La machine est partagée et sa charge n'est pas la mienne seule : pendant `fin1` et
`fin2`, des fichiers que ce lot ne modifie pas (l126, l145) ont ralenti aussi ; juste après, la suite de tests d'un
autre projet et un autre Chromium tournaient. La cause du ralentissement de `fin5` n'a pas été cherchée. Il n'y a pas
d'autre mesure « avant » : le gain sous une forte charge n'est pas connu.

**Verte deux fois de suite** : `fin4` puis `fin5`. Entre les deux, seul le test l130 a changé (ci-dessous), avec un
commentaire de `cadence.yaml` et ce dossier.

**Mémoire** : au plus haut 11,4, 12,0 et 11,2 Go pour les processus de la porte (PSS, `fin3` à `fin5`), sous une limite de
16 Go dans `cadence.yaml` (10,3 Go y étaient notés avant ce lot). La porte n'a pas été jouée sous cette limite.

`apres1` à `apres3` précèdent la correction de la reprise des coupures et celles de la relecture ; les passages `fin`
portent le code d'après. Avec eux, les mesures dépassent les 15 minutes prévues par la consigne.

## Ce qui a changé

1. **Un navigateur et un serveur par fichier** (un par test avant). `node --test` lance un processus par fichier :
   un seul navigateur pour toute la suite demanderait un serveur commun et ferait dépendre les fichiers l'un de
   l'autre. Les contextes d'un test sont fermés à sa fin.
2. **Attentes fixes** : `networkidle` (500 ms de silence par page) est remplacé partout par `pageStable`, qui attend
   îlots, polices, schémas et césure. Des attentes fixes restent dans `navbar.e2e` (6) et `nouveautes-page.e2e` (5),
   de 100 à 400 ms : plusieurs prouvent que rien n'arrive (pas de pastille, pas d'ouverture au survol), ce qui n'a
   pas de signal à attendre ; je n'ai pas cherché à convertir les autres.
3. **Pages de front** : les grands balayages ouvrent jusqu'à 4 pages à la fois. C'est du parallélisme en plus à
   l'intérieur d'un fichier ; le nombre de fichiers en parallèle n'a pas changé. La mémoire de toute la machine est
   montée de 13 à 14 Go pendant `apres2` et `apres3` (29,2 → 42,4 Go et 30,1 → 43,8 Go).
4. **l74, l88 et page-hero coupés en deux fichiers** : mêmes pages, largeurs, mesures et seuils.
5. **Calcul du contraste** : la luminance d'un pixel se lit dans une table ; mêmes valeurs.

Rien d'autre n'a été réduit : **aucun test retiré, aucune largeur retirée, aucun test fusionné ni déplacé vers une
lecture de fichier**. Ce n'est pas que la cible soit atteinte sans cela : avec le code final (`fin1` à `fin5`), elle
est manquée à trois passages sur cinq. Ces pistes restent ouvertes ; leur gain n'a pas été mesuré.

## Rouges rencontrés

- `apres2`, l7-t1 : le schéma n'est jamais apparu. Cause très probable : une requête coupée par le réseau
  (`ERR_NETWORK_CHANGED`) après le chargement, que `networkidle` laissait reprendre et que ma première version ne
  reprenait plus. Panne reproduite par simulation (l130), puis corrigée dans `pageStable`. La coupure de ce passage
  précis n'a pas été enregistrée.
- `fin1` et `fin2`, plan-path : le relevé de ce dossier, pas encore commité, recopiait un titre de test qui cite
  l'ancien chemin du plan, interdit hors de ce test. Relevé corrigé, test inchangé.

- `fin3`, l130 (« jamais deux gestes à la fois ») : défaut de ce test, écrit par ce lot. Il ne notait la fin d'un geste
  que s'il réussissait ; un geste interrompu par la relance passait pour un geste encore en cours. Cas reproduit exprès,
  rouge puis vert. En le corrigeant, j'ai vu qu'il restait vert sans la garde qu'il devait vérifier : il fait maintenant
  durer le premier geste au-delà de la relance, et devient rouge quand la garde est retirée (deux essais sur deux).

## Pannes introduites exprès

Dans `src/pages/videos.astro`, puis fichier restauré : l74 à 390 px (texte orangé à 1,76:1), l88 balayage (défilement
latéral de 132 px à 768 px), l97 (« undefined » affiché) et page-hero-large (titre à 2,14:1 à 1920 px) sont devenus
rouges. La relecture a refait trois pannes (l97, page-hero-large, l74 à 390 px) dans une copie du site : rouges aussi.

## Chaque fichier

« Avant » est le passage `avant`, « après » le passage `apres3`, le dernier des trois mesurés pour la durée. Un tiret
marque un fichier créé par ce lot. « Dernière fois rouge » : aucun champ du projet ne l'enregistre ; la date vient des
messages de commit lus à la main ou de ce lot, sinon « inconnu ».

<!-- tableau -->

| Fichier (`frontend/tests/`) | Avant (s) | Après (s) | Tests | Ce qu'il protège (titre de son premier test) | Dernière fois rouge |
|---|---:|---:|---:|---|---|
| l88-cesure.e2e.test.mjs | 309,9 | 150,7 | 13 | les pages citées par les revues sont dans dist | inconnu |
| l74-contraste-accent.e2e.test.mjs | 294,5 | 204,2 | 2 | L74 — texte orangé sur le fond fixe ≥ 4,5:1 au pire pixel, toutes les pages, 1440 px, en haut de fenêtre | inconnu |
| l88-cesure-balayage.e2e.test.mjs | — | 179,5 | 1 | aucun mot coupé sans trait, aucune césure inutile ni trop courte, aucun U+00AD lisible ni défilement latéral — 320, 390 et 768 px, texte de 100 à 200 % | inconnu |
| l87-jour-mois.e2e.test.mjs | 176,8 | 47,5 | 2 | L87 — jour et mois sur la même ligne partout, aucune page plus large que l'écran (320 px 200 %, 390, 1440) | inconnu |
| l74-contraste-accent-390.e2e.test.mjs | — | 174,3 | 1 | L74 — texte orangé sur le fond fixe ≥ 4,5:1 au pire pixel, toutes les pages, 390 px, en haut de fenêtre | inconnu |
| page-hero.e2e.test.mjs | 162,7 | 125,2 | 122 | PageHero est utilisé par plusieurs pages (le test les trouve) | 2026-11-21 (3d4f9ac47) |
| page-hero-large.e2e.test.mjs | — | 136,1 | 121 | PageHero : sur-titre, titre et chapeau ≥ 4,5:1 au pire pixel (1024, 1440 et 1920 px, 3 défilements, toutes les pages) | inconnu |
| l92-ponctuation-haute.e2e.test.mjs | 128,1 | 98,3 | 3 | aucun signe « : ; ? ! » seul en tête de ligne — toutes les pages, 320, 390 et 768 px, texte de 100 à 200 % | inconnu |
| l91-videos-redaction-filtres.e2e.test.mjs | 84 | 48,7 | 5 | L91 (1, 2) — « Sylvain » une fois par carte, encadré à la troisième personne | inconnu |
| l97-texte-sans-undefined.e2e.test.mjs | 72,3 | 45,7 | 1 | aucune page construite n’affiche undefined, NaN ou [object Object], îlots hydratés | inconnu |
| l106-pastille-epouse.e2e.test.mjs | 69,6 | 32,5 | 4 | sur-titres : bord droit de la pastille ≤ 12 px après la ligne la plus longue (320/375/390/1440 px) | 2026-12-03 (49c247418) |
| l95-petits-textes-200.e2e.test.mjs | 69,1 | 50 | 4 | les pages citées sont dans dist | inconnu |
| l124-learning-320.e2e.test.mjs | 64,4 | 31,5 | 2 | L124 — /learning et /videos (fr et en), 320 à 1280 px et 844 × 390, texte 100 et 200 %, espacements 1.4.12 : rien ne déborde | inconnu |
| l85-entete-texte-200.e2e.test.mjs | 55,9 | 64,1 | 4 | L85 — en-tête au texte agrandi (100 à 200 %), 320 à 1920 px, fr et en : chaque lien de la barre ou du menu est entier dans la fenêtre et cliquable | inconnu |
| l114-bascules-effet-visible.e2e.test.mjs | 54,8 | 41 | 19 | L114 — 390 px, police 100%, revue à jour : chaque clic sur une bascule se voit, aucune bascule ne bouge | 2026-12-30 (da1b29404) |
| nouveautes-page.e2e.test.mjs | 50,6 | 53,4 | 30 | dist/nouveautes/index.html est construit, titré « Nouveautés » | inconnu |
| l106-surtitre-points.e2e.test.mjs | 50,1 | 27 | 2 | sur-titres à « · » : aucune ligne ne finit par « · » (accueil + PageHero, 320/375/390 px) | inconnu |
| mots-coupes.e2e.test.mjs | 48,3 | 37 | 3 | les pages citées par la revue sont dans dist | inconnu |
| l12-gabarit-ux.e2e.test.mjs | 40,6 | 18,9 | 7 | L12 (4) — l’en-tête des pages de la barre reprend son libellé (et son groupe), sans numéro | inconnu |
| l126-carte-outil.e2e.test.mjs | 39,8 | 39,9 | 10 | L126 — case-studies/index.html : une carte par outil, chacune avec son ancre outil-&lt;id>, unique | inconnu |
| l66-mermaid-rendu.e2e.test.mjs | 36,7 | 40 | 2 | chaque &lt;MermaidDiagram> des sources arrive dans le site construit | inconnu |
| l85-espacements-texte.e2e.test.mjs | 36,5 | 42,6 | 7 | L85/t1 — espacements de texte WCAG 1.4.12, 1024 à 1440 px, fr et en : aucun contrôle de l'en-tête coupé ni hors champ | inconnu |
| l108-langues.e2e.test.mjs | 34,6 | 31 | 9 | C1 — /en/case-studies/cadence/ existe, en anglais (lang, titre, texte) | inconnu |
| l145-retard-de-revue.e2e.test.mjs | 33,9 | 34,2 | 12 | L145 — /ecosystem/, revue à jour : avertissement juste, lisible, sans débordement | inconnu |
| l83-dates-copier.e2e.test.mjs | 31,1 | 18 | 2 | L83 (m1) — les trois libellés de « Copier le lien » restent dans leur bouton, 320, 390 et 1440 px, texte 100 et 200 % | inconnu |
| l9-r3-page-hero-interligne.e2e.test.mjs | 29,3 | 39,1 | 4 | PageHero : le test trouve les pages (≥ 30) | inconnu |
| navbar.e2e.test.mjs | 28,1 | 31,5 | 14 | barre : mode attendu à chaque largeur et seuil ±1 px, six configurations ; aucun débordement, ≥ 16 px après le logo, dernier contrôle entier à l’écran | inconnu |
| l113-schemas-toutes-pages.e2e.test.mjs | 27,7 | 25,2 | 3 | L113 — les pages à schémas sont trouvées dans le site construit | inconnu |
| case-study-overflow.e2e.test.mjs | 27,5 | 26,4 | 2 | les études de cas sont trouvées | inconnu |
| l24-contraste-entete.e2e.test.mjs | 23 | 25,4 | 4 | témoin L24 : la mesure partagée de l’en-tête rougit sur un en-tête cassé (trois tests) | inconnu |
| plan-page.e2e.test.mjs | 22,7 | 25,5 | 11 | dist/plan-de-travail/index.html est construit, titré « Plan de travail » | inconnu |
| l111-barre-anglaise.e2e.test.mjs | 21,2 | 20,6 | 1 | barre anglaise : mode attendu à chaque largeur et seuil ±1 px, six configurations ; aucun débordement, ≥ 16 px après le logo | inconnu |
| l78-learning.e2e.test.mjs | 19,4 | 9 | 4 | L78 — le texte du catalogue ne promet ni tri ni filtre de langue | inconnu |
| l9-guides-ux.e2e.test.mjs | 18,9 | 12 | 11 | M1 — chaque section a un id, le sommaire les liste toutes dans l'ordre, chacune ramène au sommaire | inconnu |
| l104-schemas-200.e2e.test.mjs | 18,8 | 17,1 | 4 | L104 R1 — au téléphone, texte des schémas à 200 % ≥ 2 × celui à 100 % (titres et détails), sans défilement latéral | inconnu |
| l78-fil-learning.test.mjs | 18,3 | 3,4 | 4 | stripHtml garde le code cité entre accents graves | inconnu |
| l76-latest-news-rendu.test.mjs | 17,9 | 4,1 | 1 | LatestNews : seules les entrées au lien http(s) sont rendues | inconnu |
| l78-suite-fil.test.mjs | 17,8 | 3,6 | 5 | (1) accent grave entre deux lettres : du texte, pas un code cité | inconnu |
| l110-schemas-libelles.e2e.test.mjs | 17,4 | 14,2 | 3 | L110 — aucun libellé ne déborde ni n'en chevauche un autre, deux langues, 4 largeurs, 100 et 200 % (polices web bloquées) | inconnu |
| l134-date-longue-320.e2e.test.mjs | 17,1 | 17,6 | 2 | L134 — /learning et /videos (fr et en) à 320 px, texte 200 % et espacements 1.4.12, police 16, 20 et 32 px : chaque date tient dans sa boîte | inconnu |
| l7-r1-schemas-a11y.e2e.test.mjs | 16,4 | 8,7 | 6 | L7 r1/1 — le schéma de l'atelier tient entier dans son cadre à 1024 et 1440 px, texte ≥ 11 px | inconnu |
| l9-r1-guides-ux.e2e.test.mjs | 16 | 10,4 | 6 | R1 — la légende du tunnel ne contredit plus le dessin (texte de la page) | inconnu |
| l6-ecosystem-ux.e2e.test.mjs | 15,1 | 7,2 | 10 | L6/t1 — les filtres de catégorie exposent leur état (aria-pressed) | inconnu |
| l136-noms-outils.e2e.test.mjs | 14,9 | 14,5 | 3 | L136 — /case-studies/ : chaque nom d’outil se lit en entier, sans « … » (320 à 1280 px, texte 100 et 200 %) | inconnu |
| l111-barre-pied-langue.e2e.test.mjs | 11,7 | 9,3 | 7 | B1 — chaque page construite : barre et pied dans la langue de la page (anglais sous /en/, français ailleurs) | inconnu |
| l7-t1-schema-200.e2e.test.mjs | 11,7 | 6,6 | 2 | L7/t1 R1 — la figure du schéma de l'atelier reste dans l'écran, texte 100 et 200 % | 2026-12-30 (ce lot, passage `apres2`) |
| l81-videos-learning.e2e.test.mjs | 10,7 | 4,9 | 4 | L81 (5) — aucun lien ni bouton qui affiche « ↗ » ne la recopie dans son nom, sur tout le site | inconnu |
| l8-contraste-pixels.e2e.test.mjs | 9,4 | 11 | 1 | L8 — textes discrets des études ≥ 4,5:1 au pire pixel, 1440 et 390 px | inconnu |
| l5-theory-ux.e2e.test.mjs | 8,6 | 4,6 | 4 | L5 — le sommaire du téléphone liste toutes les sections, dans l’ordre | inconnu |
| l112-langue-globale.e2e.test.mjs | 8,3 | 6,4 | 6 | G1 — chaque page française a sa version /en/ ; sans traduction : texte français, bandeau, langue fr, canonique vers la page française | inconnu |
| l144-livre-dix-entrees.e2e.test.mjs | 8,1 | 5,3 | 3 | chaque lien vers une carte d’outil mène à une ancre construite de Tools tested | inconnu |
| l38-etudes-aetherwx.e2e.test.mjs | 7,9 | 7,3 | 12 | R1 — chaque étude touchée porte « Mis à jour le &lt;date> » avec une date valide, en tête de colonne | inconnu |
| l10-videos-ux.e2e.test.mjs | 7 | 3,2 | 4 | L10 (6, 7) — titres : h1 puis h2, titres anglais en lang="en", noms propres et titres français sans | inconnu |
| l35-dernier-releve.test.mjs | 6,9 | 4,9 | 7 | dernier relevé = passage du batch, pas le plus récent fetchedAt (cas du 9 mai / 23 novembre) | inconnu |
| l112-contenu-partage.test.mjs | 6 | 4 | 8 | R1 — chaque page traduite sous src/pages/en/ n’est qu’une enveloppe du composant partagé avec la page française | inconnu |
| l109-a-tester-suites-ux.e2e.test.mjs | 5,8 | 2,7 | 4 | L109 — nouveautés à tester à 768 px : cartes à leur hauteur, compteur explicite, lang déduit | inconnu |
| l11-about-ux.e2e.test.mjs | 5,8 | 2,2 | 5 | L11 (1, 2) — un h2 par bloc, titre anglais en lang="en" | inconnu |
| l142-lecons.test.mjs | 5,8 | 5,9 | 20 | la vraie source, jamais relue : rien n’est publié, les quatre leçons attendent, nommées par leur ligne | inconnu |
| l21-revue-contenu.e2e.test.mjs | 5,8 | 6,5 | 10 | L21 — /ecosystem/ affiche sa dernière revue, son rythme et la prochaine | 2026-12-30 (da1b29404) |
| l32-mineurs.e2e.test.mjs | 5,5 | 5,3 | 2 | diagramme Mermaid : « Agrandir », plus la zone du schéma seulement si elle défile, et alors nommée | inconnu |
| l61-schemas-aetherwx-telephone.e2e.test.mjs | 4,9 | 4,4 | 3 | R1 — à 360 px, le plus petit texte de chaque schéma Mermaid de l’étude AetherWX est rendu à 11 px ou plus | inconnu |
| l7-atelier-ia-ux.e2e.test.mjs | 4,8 | 1,9 | 4 | L7/t1 — chaque carte d'outil a un titre qui nomme l'outil et son rôle, dans une liste titrée | inconnu |
| l25-surtitre-accueil.e2e.test.mjs | 4,4 | 4,5 | 8 | accueil : sur-titre ≥ 4,5:1 au pire pixel, fond autour des lettres compris (6 largeurs, 3 défilements) | inconnu |
| hydration.e2e.test.mjs | 4,3 | 2,7 | 4 | L29 — /atelier-ia/ : 0 message d'hydratation en console | inconnu |
| l102-prompt-tutoiement.test.mjs | 4 | 1,4 | 1 | L102 — le prompt du batch Learning demande le tutoiement et proscrit le vouvoiement | inconnu |
| l130-reprise-coupure.e2e.test.mjs | 3,9 | 3,5 | 5 | L130 — une feuille de style coupée relance la navigation : la page est mesurée avec sa CSS | 2026-12-30 (ce lot, passage `fin3`) |
| l4-learning.e2e.test.mjs | 3,8 | 2,8 | 2 | L4 — articles des sources anglophones marqués lang="en" (WCAG 3.1.2) | inconnu |
| l115-schema-besoins.e2e.test.mjs | 3,6 | 3,3 | 1 | L115 — flèches avec un trait, libellés ≥ 11 px, sans chevauchement (police web et de repli) | inconnu |
| l3-start.e2e.test.mjs | 3,5 | 3,4 | 6 | R1 — chaque section de /start est annoncée par un titre h2, sous le h1 unique | inconnu |
| l73-pourquoi-cadence.e2e.test.mjs | 3,3 | 1,8 | 18 | R1 — la page est construite, titrée « Pourquoi cadence », avec un seul h1 | inconnu |
| l89-recherche-alias.e2e.test.mjs | 3,3 | 2,4 | 1 | L89 — la recherche de /learning retrouve les anciens termes anglais et ignore les accents | inconnu |
| l76-batch-liens.test.mjs | 2,9 | 3,9 | 1 | batch : seules les entrées http(s) sont écrites, une entrée piégée existante est retirée | inconnu |
| l103-parcours-v2.e2e.test.mjs | 2,7 | 1,9 | 7 | R1 — le parcours V2 suit run → porte et intégration sur main → revue → livraison → QA, dans le dessin et le nom accessible | inconnu |
| l35-nouveautes-a-tester.e2e.test.mjs | 2,5 | 1,2 | 2 | L35 — nouveautés à tester à 1440 px : sourcées, datées, sans débordement | inconnu |
| l60-livre-suite.e2e.test.mjs | 2,5 | 2,5 | 7 | R1 — à 320 px avec barre de défilement classique, aucun schéma ne fait défiler la page ni ne sort à gauche | inconnu |
| l64-photo-big-blue.test.mjs | 2,5 | 2,2 | 7 | L64 — big-blue-tower-480.jpg : 480×639, ≤ 300 Ko, aucune métadonnée (EXIF, GPS, XMP, ICC) | inconnu |
| l77-controle-patch.test.mjs | 2,2 | 1,9 | 17 | admis : modification et création de flux JSON, puis git apply les applique | inconnu |
| l28-page-404.e2e.test.mjs | 2,1 | 2,1 | 3 | L28 — le build publie 404.html à la racine, hors index et sans URL canonique | inconnu |
| l90-videos-suite-l82.e2e.test.mjs | 2,1 | 1,6 | 3 | L90 (3) — titre original de la conférence de Boris Cherny, tel que sur YouTube, en lang="en" | inconnu |
| l20-nouveau-projet.e2e.test.mjs | 2 | 1,3 | 6 | les cinq volets du lot ont chacun leur section | inconnu |
| l121-tiret-cadratin.e2e.test.mjs | 1,5 | 1 | 2 | l'oracle voit la coupure avant un tiret cadratin collé, permet celle d'après | inconnu |
| l116-contraste-fleches.e2e.test.mjs | 1,4 | 1,4 | 1 | L116 — flèches du schéma des besoins : ≥ 3:1 en sombre, clair inchangé | inconnu |
| l150-navigateur-partage.e2e.test.mjs | — | 1,3 | 5 | premier test : laisse un contexte ouvert, un stockage écrit, une horloge « en retard » | inconnu |
| livre-de-bord-page.e2e.test.mjs | 1,2 | 2 | 5 | R7 — dist/livre-de-bord/index.html est construit, titré, avec un h1 | inconnu |
| livre-de-bord-schemas.e2e.test.mjs | 1,2 | 1,7 | 6 | R15 — le schéma de la boucle va de la production à la décision (porte, revue, QA) avec une reprise | inconnu |
| l84-ecc.e2e.test.mjs | 1,1 | 1,3 | 9 | L84 — le contrôle des nombres voit un chiffre inventé et laisse passer ceux du rapport | inconnu |
| nouveautes.test.mjs | 1,1 | 2,1 | 9 | le JSON versionné existe et porte une entrée par fichier de docs/nouveautes/ | 2026-11-19 (fb647b1d3) |
| l54-livre-schemas-telephone.e2e.test.mjs | 1 | 1,2 | 3 | R1 — à 390 px, le plus petit texte de chaque schéma du Livre de bord est rendu à 11 px ou plus | inconnu |
| l58-verite-theory-start-learning.e2e.test.mjs | 1 | 1 | 6 | R1 — /theory : minimums de cache Opus 4.7 = 2048 et Sonnet 4.6 = 1024 (plus 4096 pour Opus 4.7) | inconnu |
| l70-astro7-mermaid12.e2e.test.mjs | 0,9 | 1 | 3 | Astro 7 : compressHTML reste à true (le défaut « jsx » colle les mots entre éléments inline) | inconnu |
| l31-mineurs.e2e.test.mjs | 0,8 | 0,7 | 5 | index des études de cas : plus d’accent grave Markdown brut dans les cartes | inconnu |
| l33-cadence-lead-memoire.e2e.test.mjs | 0,8 | 1 | 7 | L33 R1 — le lead et ses créneaux : lead, créneau occupé par un cadence run, créneau libre, retour au lead | inconnu |
| cadence-schemas.e2e.test.mjs | 0,7 | 0,9 | 15 | R1 — chaque schéma SVG, chacun avec titre, description et légende | inconnu |
| l18-tutoiement.e2e.test.mjs | 0,4 | 0,4 | 8 | L18 — le détecteur voit le vouvoiement et laisse passer citations, tiers et faux amis | inconnu |
| plan-public.test.mjs | 0,4 | 0,8 | 16 | un lot n’apparaît que visible ET avec un titre public ; titre de Nouveauté pour les livrés seulement ; abandonnés absents | inconnu |
| l138-etudes-insecables.e2e.test.mjs | 0,3 | 0,2 | 4 | L138 — aucune étude de cas ne manque une insécable (guillemets, unités, milliers, ponctuation haute) | inconnu |
| l142-lecons-formes.test.mjs | 0,3 | 0,3 | 31 | liste privée : mot entier, sans casse ni accent, formes voisines et code en ligne ; rien d’autre | inconnu |
| l62-titres-publics.test.mjs | 0,3 | 0,3 | 8 | L62 — R1 : un titre de Nouveauté de plus de 80 caractères, sur un lot visible en cours, est signalé | inconnu |
| l128-polices-hebergees.e2e.test.mjs | 0,2 | 0,2 | 4 | R1 — aucun fichier du build ne référence fonts.googleapis.com ni fonts.gstatic.com | inconnu |
| l8-etudes-structure.e2e.test.mjs | 0,2 | 0,2 | 9 | les études de cas sont trouvées | inconnu |
| l87-jour-mois-dist.test.mjs | 0,2 | 0,1 | 2 | L87 — aucune paire jour + mois séparée par une espace ordinaire dans le HTML construit | inconnu |
| cadence-case-study.e2e.test.mjs | 0,1 | 0 | 17 | R1 — la page est construite, titrée, avec un seul h1 | inconnu |
| l126-verdicts.test.mjs | 0,1 | 0,1 | 53 | L126 — chaque verdict a un badge lisible sans la couleur : libellé, glyphe et bord qui lui sont propres | inconnu |
| l133-etudes-format.e2e.test.mjs | 0,1 | 0,3 | 5 | L133 — prosePage : titre, description et &lt;main>, sans code, schéma ni citation de tiers | inconnu |
| l138-typo-fr.test.mjs | 0,1 | 0 | 3 | L138 — trous : chaque forme fautive relevée par les revues est vue | inconnu |
| l37-etudes-apps-loisir.e2e.test.mjs | 0,1 | 0 | 10 | R1 — chaque étude est datée en tête de sa dernière mise à jour et porte le dépôt qu'elle décrit | inconnu |
| l76-liens-flux.e2e.test.mjs | 0,1 | 0,1 | 2 | aucun lien du site construit ne commence par javascript:, data: ou vbscript: | inconnu |
| l76-liens-flux.test.mjs | 0,1 | 0 | 3 | safeHttpUrl : refuse les protocoles autres que http(s) | inconnu |
| l89-learning-francais.e2e.test.mjs | 0,1 | 0 | 4 | L89 — aucun anglicisme relevé dans le texte de /learning | inconnu |
| l93-cadence-v1.e2e.test.mjs | 0,1 | 0,1 | 16 | R1 — la page dit clairement que la V1 = versions 1.x, les vagues orchestrate | inconnu |
| l99-garde-petites-polices.test.mjs | 0,1 | 0,1 | 6 | raccourci CSS font: &lt;N>px sous 12 px | inconnu |
| lisibilite.test.mjs | 0,1 | 0,2 | 14 | R1 — les mots se comptent dans &lt;main> seulement, sans script, style ni SVG | inconnu |
| news-badge.test.mjs | 0,1 | 0,2 | 17 | premier visiteur (aucune visite mémorisée) : rien n’est marqué nouveau | inconnu |
| plan-path.test.mjs | 0,1 | 0,2 | 2 | L40 — le plan est à .cadence/raf.yaml et plus à l’ancien chemin | 2026-12-30 (ce lot, passages `fin1` et `fin2`) |
| l150-de-front.test.mjs | — | 0,1 | 4 | chaque cas est joué une fois, résultats dans l'ordre, jamais plus de n à la fois | inconnu |
| case-studies-index.e2e.test.mjs | 0 | 0 | 3 | L47 R1 — tout lien « ↗ GitHub » de l’index a un href https non vide | inconnu |
| evatosorus-l41.e2e.test.mjs | 0 | 0 | 7 | R1 — date de mise à jour et relevé de pages du 22 novembre 2026 (build : 1 536 pages, 1 513 fiches) | inconnu |
| format-date.test.mjs | 0 | 0 | 6 | formatDay (YYYY-MM-DD) : « 1er » le premier du mois, chiffre simple ensuite | inconnu |
| inline-code.test.mjs | 0 | 0 | 3 | `x` devient &lt;code>, le reste est échappé | inconnu |
| jour-mois.test.mjs | 0 | 0 | 5 | un jour suivi d'un mois est lié par une insécable, l'année garde son espace | inconnu |
| l100-stack-annoncee.test.mjs | 0 | 0 | 7 | README.md, section Stack : chaque bibliothèque citée est dans package.json, à la version annoncée | inconnu |
| l101-unslop.e2e.test.mjs | 0 | 0 | 2 | L101 — carte unslop dans « Testé » seulement, verdict, licence, sans badge daté ni étude de cas | inconnu |
| l101-unslop.test.mjs | 0 | 0 | 8 | L101 — unslop : source, statut testé, licence, pas d’étude de cas ni de badge daté | inconnu |
| l107-outils-27-11.test.mjs | 0 | 0 | 6 | L107 — impeccable : fiche testée, verdict, source et mesures de la note | inconnu |
| l108-langues.test.mjs | 0 | 0 | 6 | R1 — langue d’une adresse : /en/… en anglais, tout le reste en français | inconnu |
| l111-libelles-site.test.mjs | 0 | 0 | 4 | R1 — les deux langues ont les mêmes entrées, dans le même ordre, vers les mêmes adresses | inconnu |
| l116-contraste-fleches.test.mjs | 0 | 0 | 4 | L116 — thème sombre : flèches ≥ 3:1 sur le fond et sur les boîtes | inconnu |
| l117-legende-photo.test.mjs | 0 | 0 | 7 | L117 — formateur : « Photo du » pour une photo, « Capture du » pour une capture, en français | inconnu |
| l118-attendus-en.test.mjs | 0 | 0 | 2 | L118 — section /en/&lt;route>/ : bandeau, contrôle unique, liens sous /en/, interdits | inconnu |
| l119-legende-video.test.mjs | 0 | 0 | 2 | L119 — formateur : « Capture vidéo du » en français, « Screen recording from » en anglais | inconnu |
| l120-points-de-suspension.test.mjs | 0 | 0 | 2 | L120 — aucune espace sécable avant « … » dans toutes les entrées Nouveautés | inconnu |
| l122-bancs-02-12.test.mjs | 0 | 0 | 8 | L122 — elephant-goldfish-model : source, statut, verdict et mesures du banc du 02-12 | inconnu |
| l122-outils-vercel-labs.e2e.test.mjs | 0 | 0 | 5 | L122 — chaque groupe annonce le nombre de cartes qu’il contient, d’après le catalogue | inconnu |
| l122-outils-vercel-labs.test.mjs | 0 | 0 | 10 | L122 — vercel-skills : statut, verdict, source et mesures du banc | inconnu |
| l133-insecables-fiches.test.mjs | 0 | 0,1 | 19 | L133 — le détecteur voit chaque espace sécable et laisse passer le code, les ratios et les noms de commande | inconnu |
| l135-recherche-anglaise.e2e.test.mjs | 0 | 0 | 4 | L135 — /en/learning/ : aucun « Rechercher », libellé de recherche anglais marqué lang="en" | inconnu |
| l139-avatar-pandora-decembre.e2e.test.mjs | 0 | 0 | 6 | R1 — l'étude est datée du 7 décembre 2026 et dit ce que ce rafraîchissement couvre | inconnu |
| l142-lecons-page.e2e.test.mjs | 0 | 0,1 | 3 | lecture du HTML : « &lt; », « > » et « & » d’une leçon se relisent tels quels | inconnu |
| l144-livre-semaines.test.mjs | 0 | 0 | 12 | C1 : une entrée par semaine de W45 à W51, la plus récente en tête, aucune pour W52 | inconnu |
| l156-finance-tracker-rafraichi.e2e.test.mjs | 0 | 0 | 7 | R1 — plus de tool_choice forcé : sonnet-5-5 le refuse, l'étude décrit auto + strict + relance | inconnu |
| l176-finance-tracker-novembre.e2e.test.mjs | 0 | 0 | 5 | R1 — l'étude est datée une seule fois, en tête (30 novembre 2026 depuis L205) ; relevé du 21 novembre gardé ; plus de mise à jour au 31 octobre | inconnu |
| l205-finance-tracker-titulaire-comparaison.e2e.test.mjs | 0 | 0 | 6 | R1 — l'étude est datée du 30 novembre 2026 et dit ce qui a été relu ce jour-là | inconnu |
| l21-revue-contenu.test.mjs | 0 | 0 | 7 | L21 — les cinq pages de contenu ont une revue datée et un rythme | inconnu |
| l23-page-hero-source.test.mjs | 0 | 0 | 3 | aucune page ne recopie le gabarit de l'en-tête (section codex-grid + h1) hors PageHero | inconnu |
| l271-ol-companion-carrieres-classement.e2e.test.mjs | 0 | 0 | 7 | R1 — le complément du 30 novembre 2026 reste daté ; le relevé du 22 novembre reste daté comme tel | inconnu |
| l277-ol-companion-jeux-video.e2e.test.mjs | 0 | 0 | 8 | R1 — l'étude est datée du 3 décembre 2026 ; les relevés du 22 et du 30 novembre restent datés comme tels | inconnu |
| l35-nouveautes-a-tester.test.mjs | 0 | 0 | 9 | L35 — le catalogue lu par le test a toutes ses entrées | inconnu |
| l38-etude-fraicheur.test.mjs | 0 | 0 | 9 | R1 — la date de mise à jour s'écrit au format du site | inconnu |
| l39-etudes-datees.e2e.test.mjs | 0 | 0,1 | 7 | R1 — chaque étude d'app porte en tête une date de mise à jour et les dépôts qu'elle décrit | inconnu |
| l41-avatar-pandora-images-pandora-vivante.e2e.test.mjs | 0 | 0 | 7 | R1 — le relevé du 17 novembre et le complément du 30 novembre restent datés comme tels | inconnu |
| l53-motifs-editeurs.test.mjs | 0 | 0 | 19 | L53 — motifs revérifiés du dernier rapport : champ « motif » fermé, source chez l’éditeur, constat au relevé | inconnu |
| l53-veille-outils.test.mjs | 0 | 0 | 8 | L53 — le rapport du relevé commun couvre chaque outil : étoiles, push, licence, même verdict | inconnu |
| l55-verite-topologie.e2e.test.mjs | 0 | 0 | 7 | R1 — accueil : Kubernetes + GitOps ne vaut que pour 4 apps sur le total | inconnu |
| l56-drona23-description.test.mjs | 0 | 0 | 1 | L56 — claude-token-efficient : la description cite les étoiles du badge, pas 5.4k | inconnu |
| l56-verite-outils.e2e.test.mjs | 0 | 0 | 15 | R1 — archify : licence Apache-2.0 (et non MIT) | inconnu |
| l57-verite-apps.e2e.test.mjs | 0 | 0 | 5 | R1 — evatosorus : nombre de pages relevé et daté (1 536 au 22-11-2026, L41 ; 1 533 au 17-11 par L39), plus 1527 | inconnu |
| l59-suite-verite.e2e.test.mjs | 0 | 0 | 8 | R1 — /theory : « &lt;project> » reste visible dans le chemin de la mémoire auto (jamais avalé comme une balise) | inconnu |
| l63-verite-apps-loisir.e2e.test.mjs | 0 | 0 | 7 | R1 — aucune barre oblique inverse affichée sur les trois études, et « d'après » est écrit sans | inconnu |
| l72-superpowers.e2e.test.mjs | 0 | 0 | 4 | L72 — fiche Superpowers : source, licence, statut, sans étude de cas | inconnu |
| l74-accent-opaque.test.mjs | 0 | 0 | 1 | L74 — aucun texte accent semi-transparent (text-claude/NN) dans les sources | inconnu |
| l8-contraste-jetons.test.mjs | 0 | 0 | 4 | les jetons de texte existent dans la charte | inconnu |
| l82-videos-francais.e2e.test.mjs | 0 | 0 | 3 | L82 — aucun anglicisme relevé dans le texte visible de /videos | inconnu |
| l86-learning-about-francais.e2e.test.mjs | 0 | 0 | 3 | L86 — aucun anglicisme relevé dans le texte de /learning | inconnu |
| l88-cesure-regles.test.mjs | 0 | 0,1 | 4 | un sigle se détache du mot qui suit, son « s » d'attaque compris | inconnu |
| l89-recherche-alias.test.mjs | 0 | 0 | 3 | normaliserRecherche : sans accent, sans casse, trait d’union et espaces repliés | inconnu |
| l92-ponctuation-haute.test.mjs | 0 | 0 | 9 | l'espace devant « : » devient une insécable, devant « ; ? ! » une fine insécable | inconnu |
| livre-de-bord.test.mjs | 0 | 0,1 | 15 | R1 — weekOf donne la semaine ISO, y compris aux bords de l’année | inconnu |
| news-anchor.test.mjs | 0 | 0,1 | 4 | fragment exact, avec ou sans « # » → slug | inconnu |
| ol-companion-l222.e2e.test.mjs | 0 | 0,1 | 12 | R1 — plus d'en-têtes imités vers 365scores : l'app se nomme (L267) | inconnu |
| orchestrate-gate.test.mjs | 0 | 0 | 3 | L42 — porte.test lance la suite sans reconstruire le site | inconnu |
| verite-site.test.mjs | 0 | 0 | 12 | R1 — chaque page du site a sa section « ## `/route` » dans le rapport | inconnu |
