---
title: "Quatre outils testés de plus : EGM, Ponytail, claude-code-setup et harness"
date: 2026-12-02
created: 2026-12-02T13:05+01:00
lots: [L122]
captures:
  - { file: captures/L122-bancs-02-12.png, alt: "Trois nouvelles cartes du catalogue des outils testés : Elephant-Goldfish Model (EGM) de google, Ponytail de DietrichGebert et claude-code-setup d'anthropics, avec leur catégorie, leur licence, leur fiche complète et leur verdict" }
  - { file: captures/L122-harness.png, alt: "La carte harness de revfactory dans le catalogue des outils testés : plugin, licence Apache-2.0, sa fiche complète et son verdict, reject hard" }
---
Le catalogue des [outils testés](/case-studies/#outils-testes) compte quatre fiches de plus, passées au banc d'essai le 2 décembre 2026.

- **[Elephant-Goldfish Model (EGM)](/case-studies/#outil-elephant-goldfish-model)**, de Google, qui fait relire une spécification par des relecteurs sans le contexte de sa rédaction : skillify. Un relecteur sans contexte a trouvé dans un de nos briefs 4 décisions laissées à celui qui code, en 21 s pour 0,51 $.
- **[Ponytail](/case-studies/#outil-ponytail)**, une skill qui pousse l'agent à écrire le moins de code possible : skillify. Au banc, 29 % de code en moins, mais 4 tests au lieu de 8 ; son plugin n'a pas été gardé, ses hooks et sa ligne d'état entrent en conflit avec les nôtres.
- **[claude-code-setup](/case-studies/#outil-claude-code-setup)**, le plugin officiel d'Anthropic qui recommande des automatisations pour un dépôt : reject, rien à installer et des recommandations surtout déjà couvertes ; deux idées sont retenues à part, pour 0,18 $ sur deux dépôts.
- **[harness](/case-studies/#outil-revfactory-harness)**, de revfactory, qui génère une équipe d'agents à partir d'une phrase : reject hard, rien à reprendre. Sa skill, décrite en coréen seulement, ne se déclenche pas sur une demande en anglais ; appelée explicitement, elle a produit en une centaine de secondes trois agents et un hook de commit, une forme que notre outil de plan couvre déjà.

Chaque fiche donne les étoiles et la licence relevées le jour du banc. Aucune n'a d'étude de cas.
