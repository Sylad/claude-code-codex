---
title: "Quatre outils de vercel-labs rejoignent les outils testés"
date: 2026-12-02
created: 2026-12-02T11:36+01:00
lots: [L122]
captures:
  - { file: captures/L122-outils-vercel-labs.png, alt: "Le haut de trois nouvelles cartes du catalogue des outils testés : skills (npx skills), UI SDK et agent-desktop, avec leur catégorie, leur licence et le début de leur fiche (ce que fait l'outil, version testée, conditions du banc)" }
---
Le catalogue des [outils testés](/case-studies/#outils-testes) compte quatre fiches de plus, toutes publiées par vercel-labs et passées au banc d'essai le 2 décembre 2026, sans toucher à la vraie configuration de Claude Code.

- **[skills](/case-studies/#outil-vercel-skills)** (`npx skills`), qui installe des skills pour plus de 75 agents, dont Claude Code : adopt conditionnel, en usage ponctuel, car sa télémétrie est active par défaut (on la coupe avec `DISABLE_TELEMETRY=1`) et son option `add --dry-run` installe quand même.
- **[UI SDK](/case-studies/#outil-vercel-ui)**, une bibliothèque de composants d'interface sans style : reject + watchlist, car c'est une bêta qui exige React 19 et dont la fenêtre de dialogue se décale avec Tailwind 4.
- **[agent-desktop](/case-studies/#outil-vercel-agent-desktop)**, qui pilote une app de bureau par son arbre d'accessibilité : reject + watchlist, avec un seul usage plausible chez nous, une app Windows de bureau.
- **[Native SDK](/case-studies/#outil-vercel-native)**, pour écrire des applications de bureau natives : examiné sans rien installer, reject hard, rangé dans « Sur le radar ».

Chaque fiche donne la version et les étoiles relevées le jour du banc, et ce qui ferait revoir le verdict ; les trois fiches testées disent en plus ce qui a marché et les pièges. Aucune n'a d'étude de cas.
