---
title: "Outils testés : un lien vers chaque carte, son verdict en badge et ses étoiles"
date: 2026-12-04
created: 2026-12-04T14:33+01:00
lots: [L126]
captures:
  - { file: captures/L126-cartes-outils.png, alt: "Le haut de trois cartes du catalogue des outils testés : skills (npx skills), encadrée après un clic sur son lien, avec son badge « adopt conditionnel », puis UI SDK et agent-desktop avec leur badge « reject + watchlist » ; sous chaque nom, les étoiles écrites « 41,8 k », la date du dernier push et le jour de leur relevé" }
---
Les cartes du catalogue des [outils testés](/case-studies/#outils-testes) changent sur trois points.

- **Un lien vers chaque carte** : dans une Nouveauté, le nom d'un outil mène à sa carte, encadrée en haut de l'écran, et non plus au début du catalogue, plusieurs écrans plus haut. Exemple : [skills (npx skills)](/case-studies/#outil-vercel-skills).
- **Le verdict du banc en badge**, en tête de chaque carte : adopt, adopt conditionnel, skillify, reject + watchlist, reject, reject hard ou skip, et « sans verdict » pour un outil seulement repéré. Chaque verdict a son mot et son symbole : il se lit sans distinguer les couleurs. Quand l'outil a une étude de cas, le badge reprend la décision de l'étude : SuperClaude Framework est marqué « reject + watchlist » et claude-token-efficient « skip ». Un lecteur d'écran lit le nom de l'outil, puis son verdict.
- **Les étoiles et la date du dernier push** sous le nom de l'outil, quand elles sont connues, écrites comme dans le texte de la page (« 41,8 k »). Pour un outil passé au banc après le relevé commun du 22 novembre 2026, la carte donne aussi le jour de son propre relevé : UI SDK et ECC y ajoutent la date de leur dernier push, et claude-code-setup, qui n'a pas de dépôt à lui, affiche le relevé du dépôt claude-plugins-official en le nommant.
