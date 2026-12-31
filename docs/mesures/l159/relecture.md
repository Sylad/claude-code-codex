# L159 — contrôle avant de rendre (2026-12-31)

Lot : le défaut 1, « à suivre », de la revue de L158. `porte.sh > fichier neuf du dépôt` prenait son propre relevé, qui
grossit, pour un code changé. Le défaut 2 de cette revue (seconde copie de travail imbriquée créée pendant la mesure),
mineur, n'est pas repris.

## Essais (Node 22.23.5, suite entière non jouée)

- Commande de preuve de la revue, rejouée : « accepter » avant L158 (`ddf29129d`), « non concluant » sur `main` lu à
  `e5a5970f1`, « accepter » avec ce lot.
- `porte.sh` lancé dans ce dépôt, sortie gardée dans un fichier neuf du dépôt par `>` puis par `| tee`, vrai build et un
  seul test navigateur à la place de la suite : code 0 les deux fois (`essai.txt`). Ce n'est pas une mesure de la porte.
- `frontend/tests/l155-mesure-porte.test.mjs` : 1 test rouge sur 15 avec l'ancien script, 18 verts à la fin.
- Six morceaux du script final retirés ou changés un à un : chaque fois, au moins un test rougit.
- ESLint (fichier de test) et `cadence analyse` : rien n'empire.
- Le script n'a qu'un exemplaire et un seul test le joue (`git grep porte.sh`) : pas d'autre site à traiter.

## Relecture

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L159.json`), la revue de
L158, le lot au plan et le diff à lire lui-même, sans résumé. Trois défauts, tous mineurs, tous corrigés :

1. Tout fichier ouvert en écriture par le programme au bout du tube était écarté, même un fichier de code : seule sa
   sortie l'est désormais, sauf pour `tee`. Test rouge puis vert.
2. `tee` lent (plus d'une seconde) sur un relevé déjà là : mesure refusée. Le départ est gardé fichier par fichier, le
   relevé s'écarte à la comparaison. Test rouge puis vert.
3. Le rapport de L155 ne citait qu'un des montages refusés : il liste maintenant ceux qui sont acceptés, tout autre
   compte. Texte seul, sans test ; montages joués à la main.

En corrigeant le 2, un nom de fichier contenant une barre oblique inverse n'était plus suivi : trouvé à l'essai, test
rouge puis vert.

## Leçons sans objet ici

Écran (1 bis), lot récurrent (d), lecteur Markdown (h), durée (6), nouveau refus « la source a changé » (i) : le lot n'en
porte aucun ; il réduit un refus existant.
