# L157 — relecture avant de rendre (2026-12-31)

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L157.json`), le lot au plan
et le diff `a0e710ba9..db066239e` à lire lui-même, sans résumé. Suite entière non jouée. Cinq défauts, tous dans
`rapport.md`, tous corrigés :

1. Il affirmait que la porte n'avait pas été remesurée, alors qu'une mesure du lead ne laisse pas de fichier ; et il ne
   disait pas que l'inscription de Chromium n'était pas relevée.
2. Il ne disait pas où garder le résultat de la mesure.
3. « 12 à 21 min » avait perdu sa condition.
4. « Décision déjà prise » ne disait pas qu'elle l'était d'office.
5. Il ne disait pas quelles commandes conseillées n'avaient pas été jouées.

Aucun test ajouté : ce sont des phrases d'un rapport (choix de L153). Ce lot ne change aucun code ; aucun test n'a été
joué, ni build, ni analyse.

Leçons contrôlées sur le diff : (a) phrases et chiffres relus contre `etat.txt`, le plan et les fichiers de L155 ;
(e) L155 et L158 présents dans `main` lu à `ed9f450c6`. Les autres, (b), (c), (d), (f) à (j), sont sans objet : aucun code,
appariement, lecteur Markdown, empreinte ni refus dans ce diff.
