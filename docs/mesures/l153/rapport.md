# L153 — remesurer la porte avant d'ouvrir un chantier

Règle du plan (note de L153, 30-12) : installer d'abord Chromium 1260 (L151), remesurer la porte sur machine calme,
et n'engager la mesure de la fusion, de la lecture de fichier et des largeurs que si elle dépasse encore 5 min.

## État au 31-12-2026

| Étape | État |
|---|---|
| Chromium 1260 | présent sur `mini-blue`, se lance avec Node 22.23.5 (`etat.txt`) ; installation fragile (ci-dessous) |
| Machine calme | au seul instant du relevé, 11 h 03 : charge 0,17 ; 10,72 ; 28,85 sur 1, 5 et 15 min (`etat.txt`), donc juste après une forte charge |
| Porte remesurée | **non** : la consigne du lot réserve la suite entière à la porte de fin |
| Fusion, lecture de fichier, largeurs | **non mesurées** : la condition (porte remesurée à plus de 5 min) n'est pas vérifiée |

La question « ouvrir le chantier ou accepter la durée » reste donc ouverte.

## Seule durée connue avec Chromium 1260

L151 a relevé 11 min 06 pour 120 fichiers de tests, soit une partie de la suite, sans le build (`l151-apres.txt`,
copie de `docs/mesures/l151/apres.txt`, dans `main` depuis `675a0a9`). La charge était de 5,11 ; 4,83 ; 6,13 au départ et de
33,04 ; 49,80 ; 35,30 à la fin. Le relevé ne nomme pas sa machine et compte un test rouge, vert rejoué seul. C'est
très au-dessus de 5 min, mais ce n'est ni la porte entière ni une machine calme : cela ne tranche pas.

## Ce qu'il faut savoir pour la prochaine mesure

- **Ce n'est pas la même machine.** Les passages de L150 viennent de `dark-blue` : 12 cœurs, 11 fichiers de tests en
  parallèle (`../l150/rapport.md`). `mini-blue` a 20 cœurs, donc 19 fichiers en parallèle par défaut (`etat.txt`).
  La porte de fin de ce lot, si elle tourne sur `mini-blue`, ne dit pas si `dark-blue` tient les 5 min.
- **Mémoire à surveiller.** Sur `dark-blue`, la porte montait à 11,2 à 12,0 Go avec 11 fichiers en parallèle, pour une
  limite de 16 Go (`run.memoryMax`, `cadence.yaml`). Le pic avec 19 fichiers n'a pas été mesuré.
- **L151 est dans `main`** (`675a0a9`, lu quand `main` était à `f488b7d`, `main.txt`). Avec son garde, un Chromium
  absent fait échouer les tests navigateur au lieu de les sauter. Une durée ne compte que si le nombre de tests sautés
  reste celui de L150 (1).
- **Chromium 1260 peut disparaître.** Il a été inscrit au nom d'une copie de travail temporaire (message de
  `1bb4c25`) : une installation Playwright d'un autre projet sans `--no-remove` peut le retirer. Commande notée au
  plan (L151), à lancer par le lead depuis le dépôt principal, non jouée ici :
  `cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium`.

## Décision proposée au lead

1. Réinscrire Chromium 1260 depuis le dépôt principal (commande ci-dessus). L151 n'est pas à reporter.
2. Jouer la porte (build et tests) en trois passages sur `dark-blue` calme, une seule version de Node, en notant la
   charge et les tests sautés. Un seul passage ne suffit pas : L150 va de 247 à 419 s sur cette machine.
3. Médiane sous 5 min : accepter la durée et clore. Sinon : ouvrir le chantier (fusion, lecture de fichier, largeurs).

## Relevés et champs fixes

Lignes reprises telles quelles des relevés, et proposition en champs. Le test ne lit que ce bloc ; le texte reste libre.

```releves
charge : 0.17 10.72 28.85
# Charge (1, 5, 15 min) : 5.11, 4.83, 6.13 au départ ; 33.04, 49.80, 35.30 à la fin ; durée 11 min 06.
675a0a9 2026-12-31 11:02:42 +0100 fix(L151): Chromium attendu absent, les tests navigateur échouent au lieu d'être sautés
mesure proposée : machine dark-blue ; passages 3
commande : cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium
```
