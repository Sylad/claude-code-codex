---
title: "Nouvelle étude de cas : ECC, la collection tout-en-un pour Claude Code"
date: 2026-12-02
created: 2026-12-02T11:06+01:00
lots: [L84]
captures:
  - { file: captures/L84-ecc-verdict.png, alt: "Le verdict de l'étude ECC : à gauche, ce qui fonctionne (installation à blanc véridique, hooks existants préservés, désinstallation presque propre) ; à droite, ce qui pète (28 hooks, coupure de la ligne Co-Authored-By, environ 21 k tokens fixes par session, agents lancés sans mesure de gain) ; dessous, la décision reject + watchlist" }
---
Une nouvelle [étude de cas](/case-studies/ecc/) raconte le banc d'essai d'ECC (everything-claude-code), une collection tout-en-un d'agents, de skills, de commandes, de règles et de hooks pour Claude Code, testée le 23 novembre 2026 dans un bac à sable, sans toucher à la vraie configuration.

- **Ce qu'il contient**, compté dans le dépôt : 72 agents, 328 skills, 99 commandes, 122 règles et 28 hooks, pour environ 21 k tokens fixes à chaque session.
- **Ce qu'il mesure** : aucune comparaison entre ses agents et une session seule ; sa seule évaluation, sur le hook GateGuard, conclut elle-même à un gain non confirmé.
- **Le verdict** : reject + watchlist, avec les quatre conditions qui feraient revoir l'outil.
- **Trois leçons** à lire même sans adopter l'outil, dont deux méthodes d'évaluation ; la page dit qu'elles ne sont pas appliquées chez nous.

ECC apparaît aussi dans le catalogue des [outils testés](/case-studies/), avec un lien vers l'étude.
