# L157 — la remesure de la porte attend toujours le lead

**La porte n'a pas été remesurée et Chromium 1260 n'a pas été réinscrit.** La durée n'est donc ni acceptée ni refusée.

La décision est déjà prise (note du 31-12 sur L155 au plan) : le lead lance la mesure lui-même, hors session de lot.
L157 l'a confiée à une session de lot, qui ne peut pas l'exécuter :

| Étape | Pourquoi pas ici |
|---|---|
| Réinscrire Chromium 1260 depuis le dépôt principal | cette session ne travaille que dans sa copie temporaire ; lancée d'ici, la commande inscrirait la copie |
| `bash docs/mesures/l155/porte.sh` | elle joue trois fois la suite entière, interdite en session de lot |
| Tenir en 15 min | trois passages en prennent 12 à 21 (`../l155/rapport.md`) |

## État relevé (`etat.txt`)

- `main`, lu à `ed9f450c6`, contient `porte.sh` de L155 et ses corrections de L158, mais aucun résultat de la mesure :
  la seule ligne de verdict sous `docs/` est celle de l'essai de L155, avec un seul test.
- `playwright-core` attend toujours la révision 1260.
- La charge du moment y est notée ; elle ne vaut pas pour plus tard. À relire juste avant de lancer.

## À faire par le lead, à la main, sur `dark-blue`

Depuis la racine du dépôt principal :

1. `(cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium)`
2. `cat /proc/loadavg` : attendre que les deux premiers nombres soient sous 6.
3. `bash docs/mesures/l155/porte.sh`, puis suivre son verdict : médiane sous 5 min, accepter la durée et clore ;
   sinon, ouvrir le chantier fusion, lecture de fichier et largeurs. « Non concluant » : voir `../l155/rapport.md`.

Ne pas en refaire un lot confié à une session : L153, L155 et L157 ont buté tour à tour sur la même interdiction.
