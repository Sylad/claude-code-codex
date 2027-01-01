# L161 — contrôle avant de rendre (2027-01-01)

Lus en entier avant d'écrire : les revues de L160 (et sa copie) et de L68 ; au plan, L161, L160 et L68 avec leurs notes.
Aucun défaut « majeur » dans l'avis Codex de L160 : un seul, classé mineur (relevé en CRLF), laissé.
Tests ciblés seulement (`l155-mesure-porte.test.mjs`, `contrats.test.mjs`) : suite entière jamais jouée, relecture comprise.
Changement : une ligne de commentaire dans trois fichiers, une phrase de la relecture de L160, deux rendus, leurs tests.
## Rouge avant, vert après

- L160, défaut 1 : commande de la revue jouée dans un clone. Avant, `not ok 1`, « did not match the regular expression » ;
  après `b4b148f34c`, `ok 1`.
- L68, défaut 1 : `contrats.test.mjs` sur le contrat d'avant, `not ok 1`, points 57 et 58 ; sur le contrat corrigé, `ok 1`.

## Relecture

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande et les 63 points (`.cadence/contrats/L161.json`),
les pièces, le plan et le diff à lire lui-même, sans résumé. Quatre défauts, mineurs, chacun avec sa commande, corrigés :
Contrôlés un par un par le sous-agent : points (1) à (7), leçons (a) à (j), critères du lot.
1. La règle changée dans les trois fichiers à la fois faisait rougir le test. Rouge (`Missing expected exception`) puis vert.
2. Le conseil du message, suivi, mettait un titre Markdown dans `CLAUDE.md`. Le message donne la ligne exacte à écrire.
3. `porte.sh` sans son champ : le message accusait `CLAUDE.md`. Il nomme `porte.sh`.
4. Le titre du test promettait la comparaison du sens des phrases. Il dit « portent le même champ » ; renommé, sans test.

Pour 2 et 3, les cas ajoutés au test sont rouges sur l'ancienne comparaison, verts sur la nouvelle.

## Leçons
Contrôlées une par une sur le diff. Après la relecture, seuls les deux tests changés ont été rejoués.
- (a), (g) Lignes 5, 54, 56 et 57 de l'étude legacy-scan rouvertes ; preuves du contrat de L161 rouvertes une à une.
- (b) Deux reformulations, le champ cité en code en ligne, le champ doublé, perdu ou différent.
- (c) Règle changée dans `CLAUDE.md`, `porte.sh` et `rapport.md` : tests verts.
- (e) Champ lu pareil en LF et en CRLF.
- (f) `main` lu à `94c42a7651` : contient L160 (`5aa791fa74`) et L68 (`578e5cc8d3`).
- (i) La règle n'est énoncée que dans ces trois fichiers : tous portent le champ.
- Conseils des messages joués : champ faux, puis la ligne conseillée écrite dans `CLAUDE.md`, `ok 1`.
- Sans objet : écran (1 bis), écriture d'état (3), durée (6), lot récurrent (d), valeur lue avant d'agir (h), refus « la source a changé » (j).
