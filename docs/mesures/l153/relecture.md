# L153 — relecture avant de rendre (2026-12-31)

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L153.json`), le lot au
plan et le diff `7ac86e745..HEAD` à lire lui-même, sans résumé. Il n'a pas joué la suite entière. Cinq défauts dans
`rapport.md`, chacun rendu avec sa commande, tous corrigés (`frontend/tests/l153-rapport.test.mjs`, trois tests rouges
puis verts) :

1. La durée déjà relevée par L151 avec Chromium 1260 n'était pas citée.
2. La décision s'appuyait sur la porte de fin, sans dire où mesurer ni combien de fois.
3. La charge n'était citée que sur 1 min (0,17), sans 10,72 et 28,85 sur 5 et 15 min.
4. La fragilité de l'installation de Chromium 1260 n'était pas dite.
5. L'absence de L151 dans `main` était dite sans la branche où le retrouver.

Écart du relecteur : il a lu hors du dépôt un fichier du moteur et le cache des navigateurs. Le chiffre tiré du fichier
du moteur n'est pas repris dans le rapport.

Après la revue (31-12) : le point 5 partait d'un état périmé. L151 était dans `main` depuis 11 h 02 (`675a0a9`,
`main.txt`) ; le rapport le dit et ne renvoie plus à l'ancienne branche.
