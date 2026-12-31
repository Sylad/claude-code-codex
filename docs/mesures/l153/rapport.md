# L153 — remesurer la porte avant d'ouvrir un chantier

Règle du plan (note de L153, 30-12) : installer d'abord Chromium 1260 (L151), remesurer la porte sur machine calme,
et n'engager la mesure de la fusion, de la lecture de fichier et des largeurs que si elle dépasse encore 5 min.

## État au 31-12-2026

| Étape | État |
|---|---|
| Chromium 1260 | installé sur `mini-blue` ; se lance avec Node 22.23.5 (`etat.txt`) |
| Machine calme | charge sur 1 min : 0,17 à 11 h 03 (`etat.txt`) |
| Porte remesurée | **non** : la consigne du lot réserve la suite entière à la porte de fin |
| Fusion, lecture de fichier, largeurs | **non mesurées** : la condition (plus de 5 min) n'est pas vérifiée |

Aucune durée n'est donc annoncée ici, et la question « ouvrir le chantier ou accepter la durée » reste ouverte.

## Ce qu'il faut savoir pour lire la prochaine mesure

- **Ce n'est pas la même machine.** Les passages de L150 viennent de `dark-blue` : 12 cœurs, 11 fichiers de tests en
  parallèle (`../l150/rapport.md`). `mini-blue` a 20 cœurs, donc 19 fichiers en parallèle par défaut (`etat.txt`).
  Une durée prise ici ne dit pas si `dark-blue` tient les 5 min.
- **Mémoire à surveiller.** Sur `dark-blue`, la porte montait à 11,2 à 12,0 Go avec 11 fichiers en parallèle, pour une
  limite de 16 Go (`run.memoryMax`, `cadence.yaml`). Le pic avec 19 fichiers n'a pas été mesuré.
- **L151 n'est pas dans `main`** au départ de ce lot : sans son garde, un Chromium absent fait sauter les tests
  navigateur et la porte paraît courte. Une durée ne compte que si le compte des tests sautés reste celui de L150 (1).

## Décision proposée au lead

Relever la durée de la porte de fin (build et tests), avec la machine, la charge et le nombre de tests sautés :

- moins de 5 min sur `dark-blue` calme : accepter la durée, clore ;
- 5 min ou plus sur `dark-blue` calme : ouvrir le chantier (fusion, lecture de fichier, largeurs) ;
- mesure prise sur une autre machine : elle ne tranche pas pour `dark-blue`.
