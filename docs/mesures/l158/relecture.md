# L158 — contrôle avant de rendre (2026-12-31)

Lot : les deux défauts « à suivre » de la revue de L155, tous deux dans `docs/mesures/l155/porte.sh`. L155 est dans
`main` (`30fc48b`, lu quand `main` était à `d64edc7`).

## Rythme de main comparé à la mesure (leçon i)

`git log main --since=2026-12-31T10:45`, lu à `d64edc7` : 40 commits, dont 13 seulement touchent autre chose que
`.cadence/`. Ces 13 commits arrivent en cinq groupes (11 h 02, 11 h 36, 11 h 54, 11 h 57, 12 h 36), écart maximal
38 min 56 s, pour une mesure de 12 à 21 min. Le refus ne vise plus que ces commits-là : une mesure peut tenir entre deux groupes.

## Essais ciblés (Node 22.23.5, suite entière non jouée)

- `frontend/tests/l155-mesure-porte.test.mjs` : 2 tests rouges sur 10 avec l'ancien script (commit de plan seul, fichier
  non suivi réécrit), 10 verts après ; puis 2 rouges sur 12 après la relecture, 12 verts une fois corrigé.
- Chaque morceau de l'empreinte retiré à son tour : au moins un test rougit.
- ESLint (fichier de test) et `cadence analyse` : verts, joués après la porte (voir plus bas).

## Relecture

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L158.json`), la revue de
L155, le lot au plan et le diff `8ece9a1..6b84995` à lire lui-même, sans résumé. Suite entière non jouée. Quatre défauts :

1. Une copie de travail d'agent dans le dépôt faisait refuser la mesure : test ajouté, rouge puis vert.
2. Un commit de code annulé dans le même passage n'était plus vu : test ajouté, rouge puis vert.
3. Le rapport de L155 disait que tout autre commit compte, ce qui était faux pour un fichier déjà modifié au départ :
   le script le fait maintenant, même test que 2.
4. Un commit de plan peut changer la page du plan entre le build et les tests, et faire rougir le passage : risque
   ancien, verdict « non concluant » justifié. Non corrigé dans le script ; la conduite à tenir est écrite au rapport.

Reste connu : une modification non commitée puis annulée pendant un même passage n'est pas vue, avant comme après L158.

## Après la porte

La porte s'arrêtait au build (« Cannot find module 'astro/config' ») : cette copie n'avait aucun `frontend/node_modules`,
et `npx` prenait un Astro de son cache. Aucun fichier du lot en cause. Paquets du verrou installés dans la copie
(`cd frontend && ../scripts/avec-node.sh npm ci`, 548 paquets, rien à commiter) : build vert, 86 pages.
