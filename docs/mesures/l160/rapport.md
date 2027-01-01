# L160 — la porte tient sous 5 min sur `dark-blue` : durée acceptée

**Médiane : 235,3 s, soit 3 min 55, pour un plafond de 5 min.** Verdict de `porte.sh` : « accepter la durée et clore ».
Le chantier fusion, lecture de fichier et largeurs n'est donc pas ouvert (règle du plan, notes de L157 et L160).

Trois passages du build puis de la suite entière, le 01-01-2027 à partir de 12 h 21 min 34 s, sur `dark-blue` (12 cœurs,
Node 22.23.5), commit `c66f0d7e7a`. Chacun est vert (code 0) avec un test sauté, autant que dans L150.

| Passage | Durée | Charge avant (1, 5, 15 min) | Charge après |
|---|---|---|---|
| 1 | 235,3 s (3 min 55) | 1,55 ; 1,14 ; 1,33 | 39,58 ; 28,97 ; 13,04 |
| 2 | 232,0 s (3 min 52) | 39,58 ; 28,97 ; 13,04 | 45,56 ; 43,89 ; 22,94 |
| 3 | 246,6 s (4 min 07) | 45,56 ; 43,89 ; 22,94 | 42,64 ; 51,05 ; 31,24 |

Relevé brut : `porte.txt`. Total des trois : 713,9 s, soit 11 min 54.

- La machine était calme au départ (charge sur 1 et 5 min sous 6). Les passages 2 et 3 partent juste après le
  précédent, d'où leur charge haute ; aucune charge n'a été ajoutée exprès.
- Cela ne vaut que pour `dark-blue` calme : machine partagée, L150 avait relevé jusqu'à 419 s (`../l150/rapport.md`).
- Ce n'est pas un avant/après : le lot ne change rien à ce que la porte joue (dans `porte.sh`, l'en-tête seul, après la mesure). L'écart avec L150 n'est pas expliqué ici.

## Les quatre commandes de L157

| Commande | Fait |
|---|---|
| 1. Installer Chromium 1260 | jouée, code 0, mais depuis la copie de travail du lot (`etat.txt`) |
| 2. Lire la charge | lue juste avant la mesure : celle du passage 1 |
| 3. `porte.sh` | jouée depuis la copie de travail du lot, pas depuis le dépôt principal |
| 4. Garder le relevé | `porte.txt`, copié une fois la mesure finie ; rangé ici plutôt que sous `l157/`, pour qu'une mesure suivante ne le remplace pas |

Hors `.cadence/`, le code mesuré est celui de `main` lu à `c0f1159c91`, qui contient `porte.sh` de L155 avec ses
corrections de L158 et L159 (`etat.txt`).

## Reste au lead

Inscrire Chromium 1260 au nom du dépôt principal : il ne l'est toujours pas (`etat.txt`), seulement au nom de copies
temporaires. Le navigateur est là et la porte tourne ; mais une installation de Playwright faite par un autre projet sans
`--no-remove` pourrait l'effacer. Depuis la racine du dépôt principal :
`(cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium)`.
