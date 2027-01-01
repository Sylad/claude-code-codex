# L160 — contrôle avant de rendre (2027-01-01)

La suite entière n'a été jouée que pour la mesure demandée : trois passages, 11 min 54, avant toute écriture.

Patch joint, appliqué d'abord par `git am --3way` : il ne portait que l'ancien contrat du lot (50 points), en conflit avec
celui déjà commité (62 points, `c66f0d7e7a`). Le contrat à 62 points est gardé, le patch passé par `git am --skip`.

## Relecture

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande et les 62 points (`.cadence/contrats/L160.json`),
le lot au plan et le diff à lire lui-même, sans résumé. Deux défauts, mineurs, corrigés :

1. `CLAUDE.md` permettait la mesure à un lot dont c'est la demande ; l'en-tête de `porte.sh` et le rapport de L155
   l'interdisaient encore à tout lot. Les trois disent la même chose ; test rouge puis vert.
2. Une mesure suivante, gardée à l'endroit que L157 indique, aurait remplacé le relevé et fait rougir le test du rapport.
   Le relevé est rangé sous `l160/` ; le scénario du relecteur, rejoué, est rouge avant et vert après.

## Leçons

- (a) Durées, charges et médiane tenues par `frontend/tests/l155-mesure-porte.test.mjs` ; le reste relu à la main.
- (b), (h) Lecture du relevé ligne à ligne, même résultat en LF et en CRLF. Le test appariait aussi la phrase « qui peut lancer » : champ fixe depuis L161.
- (c) Scénario 2 ci-dessus.
- (e) `main` lu à `c0f1159c91` : contient L155, L158 et L159 pour `porte.sh` (`etat.txt`).
- (f) Code changé pendant la mesure : gardé par `porte.sh`, qui n'en a vu aucun ; cas déjà testés.
- (g) `porte.sh` n'a qu'un exemplaire ; seul son en-tête change, pas ses fonctions.
- Sans objet : écran (1 bis), lot récurrent (d), nouveau refus « la source a changé » (i), empreinte d'arbre (j).
