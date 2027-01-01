# L157 — la remesure de la porte attend toujours le lead

> **Suite, 01-01-2027 (L160) : la mesure est faite**, relevé dans `../l160/porte.txt`, médiane sous 5 min, durée acceptée.
> Voir `../l160/rapport.md`. Le reste de cette page dit l'état au 31-12 et n'a pas été réécrit.

**Ce lot n'a ni remesuré la porte ni réinscrit Chromium 1260.** La durée n'y est donc ni acceptée ni refusée. Si le
lead a déjà lancé la mesure à la main, ce lot ne le sait pas : `porte.sh` écrit au terminal, sans garder de fichier.

Le plan porte la réponse (note du 31-12 sur L155, « prise d'office », sur la recommandation du lot) : le lead lance la
mesure lui-même, hors session de lot. L157 l'a confiée à une session de lot, qui ne peut pas l'exécuter :

| Étape | Pourquoi pas ici |
|---|---|
| Réinscrire Chromium 1260 depuis le dépôt principal | cette session ne travaille que dans sa copie temporaire ; lancée d'ici, la commande inscrirait la copie |
| `bash docs/mesures/l155/porte.sh` | elle joue trois fois la suite entière, interdite en session de lot |
| Tenir en 15 min | risqué : 12 à 21 min estimées, si chaque passage dure comme ceux de L150 (`../l155/rapport.md`) |

## État relevé (`etat.txt`)

- `main`, lu à `ed9f450c6`, contient `porte.sh` de L155 et ses corrections de L158, mais aucun résultat de la mesure :
  la seule ligne de verdict sous `docs/` est celle de l'essai de L155, avec un seul test.
- `playwright-core` attend la révision 1260. Son inscription au nom du dépôt principal n'a pas été relevée : inconnue.
- La charge du moment y est notée ; elle ne vaut pas pour plus tard. À relire juste avant de lancer.

## À faire par le lead, à la main, sur `dark-blue`

Depuis la racine du dépôt principal :

1. `(cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium)`
2. `cat /proc/loadavg` : attendre que les deux premiers nombres soient sous 6.
3. `bash docs/mesures/l155/porte.sh | tee /tmp/l157-porte.txt`, puis suivre le verdict : médiane sous 5 min, accepter la
   durée et clore ; sinon, ouvrir le chantier fusion, lecture de fichier et largeurs. « Non concluant » : voir
   `../l155/rapport.md`.
4. Une fois la mesure finie, garder le relevé : `cp /tmp/l157-porte.txt docs/mesures/l157/porte.txt`, puis le commiter.
   Pas avant : un fichier ajouté sous `docs/` pendant la mesure la rend « non concluante ».

Aucune de ces commandes n'a été jouée dans ce lot. L155 a joué la première depuis sa copie (code 0) ; `porte.sh` n'y a
tourné qu'avec un seul test à la place de la suite.

Ne pas en refaire un lot confié à une session : L153, L155 et L157 ont buté tour à tour sur la même interdiction.
