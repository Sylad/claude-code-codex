# L155 — relecture avant de rendre (2026-12-31)

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L155.json`), le lot au
plan et le diff `a2f431947..5db331acb` à lire lui-même, sans résumé. Il n'a pas joué la suite entière. Quatre défauts,
chacun rendu avec sa commande, tous corrigés :

1. Avec `GIT_DIR` hérité, le test commitait dans le dépôt de l'appelant : test ajouté, rouge puis vert.
2. `porte.sh` ne voyait pas un fichier modifié pendant la mesure : test ajouté, rouge puis vert.
3. Le rapport donnait 11 h 02, date du commit `675a0a9`, comme l'heure de son entrée dans `main` : phrase corrigée,
   sans test (la prose du rapport n'est pas testée, choix de L153).
4. L'en-tête du test ne disait pas que `fin3` était rouge ni que les codes étaient fixés : en-tête corrigé et cas des
   vrais codes ajouté ; ce cas passait déjà, il n'a donc pas été vu rouge.

Remarques reprises : date dans la sortie du script, durée à prévoir, conduite à tenir si un test rougit deux fois.
Le script écrit la charge et la machine sans les contrôler ; le rapport le dit.
