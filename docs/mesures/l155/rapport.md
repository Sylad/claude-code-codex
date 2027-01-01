# L155 — qui remesure la porte, et où
<!-- lanceurs-porte : lead, lot-demandeur -->
> **Suite, 01-01-2027 (L160) : la mesure est faite**, voir `../l160/rapport.md`. Peut désormais la lancer : le lead, ou un
> lot dont c'est la demande. Le reste de cette page dit l'état au 31-12.

Réponse : **le lead, sur `dark-blue`, depuis le dépôt principal, hors de toute session de lot**, par
`bash docs/mesures/l155/porte.sh`. La porte n'est **pas** remesurée ici : la suite entière est interdite dans ce lot.

## État au 31-12-2026

| Étape de la recommandation | État |
|---|---|
| Remettre L151 dans `main` | sans objet : son commit `675a0a9`, daté de 11 h 02, est dans `main` lu à `c21019e40` ; la branche `mini-blue-ancien/20261231-110146` n'existe pas dans ce dépôt (`chromium.txt`) |
| Chromium 1260 sur `dark-blue` | **il y manquait** à 12 h 02 min 24 s ; installé à 12 h 02 min 29 s et lancé (`chromium.txt`, `essai.txt`) |
| Chromium 1260 inscrit au nom du dépôt principal | **non fait** : inscrit au nom de cette copie de travail, temporaire (`chromium.txt`) |
| Trois passages sur `dark-blue` calme | **non faits** : réservés au lead |
| Accepter la durée, ou ouvrir le chantier fusion, lecture de fichier et largeurs | **non tranché** : dépend de la médiane |

Le relevé de L153 (`../l153/etat.txt`) vient de `mini-blue` : 1260 y était présent, ce qui ne disait rien de
`dark-blue`. Sans lui, depuis L151, chaque test navigateur y aurait échoué.

## À faire par le lead

1. Depuis le dépôt principal, sur `dark-blue`, inscrire Chromium 1260 durablement :
   `cd frontend && ../scripts/avec-node.sh npx playwright-core install --only-shell --no-remove chromium`.
   Même commande que celle jouée ici (code 0), depuis un autre dossier.
2. Machine calme, depuis la racine du dépôt principal : `bash docs/mesures/l155/porte.sh`. Le script joue build et
   suite entière trois fois, écrit la charge à côté de chaque durée, puis la médiane et le verdict.
3. Suivre le verdict : médiane sous 5 min, accepter la durée et clore ; sinon, ouvrir le chantier. « Non concluant »
   (passage rouge, nombre de tests sautés différent de celui de L150, code changé en cours de route) : recommencer.
   Un commit qui ne touche que `.cadence/` (plan) ne compte pas comme un code changé ; un commit qui touche un autre
   fichier, si (L158). Un commit de plan qui change la page du plan entre le build et les tests peut faire rougir le
   passage : recommencer.
   La sortie peut être gardée dans un fichier du dépôt, par `>`, `>>`, `2>`, `| tee fichier` ou `| filtre > fichier` : ce
   fichier ne compte pas comme un code changé (L159). Par tout autre montage (deux tubes, boucle qui rouvre le fichier à
   chaque ligne), il compte : garder alors la sortie hors du dépôt.
   Si le même test rougit deux fois, le corriger d'abord ; `fin1`, `fin2` et `fin3` de L150 avaient chacun un rouge.

Durée à prévoir : 12 à 21 min si chaque passage dure comme ceux de L150 après réduction (247 à 419 s).

« Calme » n'est chiffré nulle part au plan. Proposition : charge sur 1 et 5 min sous 6, la moitié des 12 cœurs, au
départ du premier passage. Le script écrit la machine et la charge sans refuser ; c'est au lead d'en juger.

## Ce qui est vérifié du script

Joué pour de vrai sur `dark-blue` avec un seul test navigateur à la place de la suite (`essai.txt`) ; ses verdicts sont
testés sur les durées de L150 (`frontend/tests/l155-mesure-porte.test.mjs`). Jamais joué avec la suite entière.
