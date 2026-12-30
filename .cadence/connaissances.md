# Connaissances du projet

- les `node_modules` de la copie pointent vers le dépôt principal et contiennent les versions antérieures au lot. Utiliser `npm ls --package-lock-only` pour contrôler le verrou relu. (L143, 2026-12-30)
- Le journal du moteur du 30 décembre à 09 h 13 confirme que le lead a accepté la source `lecons-publiques.jsonl`. (L142, 2026-12-30)
- Les tests de leçons exigent un TMPDIR hors du dépôt pour que leur liste privée d’essai soit acceptée. (L142, 2026-12-30)
- Le test L53 compare les fiches au rapport, sans vérifier les motifs des verdicts auprès des éditeurs. (L53, 2026-12-30)
- `setupBrowser` saute les tests si Chromium échoue au lancement, même quand le fichier de test apparaît vert. (L144, 2026-12-30)
- Le test SSR de L145 doit être lancé depuis frontend pour que Vite résolve les imports `@/`. Chromium bloqué ici, mesures réalisées sous Firefox. (L145, 2026-12-30)
- `lecons.tsv` vit hors du dépôt, dans `/home/sylvain_ladoire/projects/developpeur/qualite/` ; `git ls-files` ne le trouve pas. (L142, 2026-12-30)
- `withViteSsr` charge sa propre instance de `PAGES_REVUES`. Une mutation en mémoire côté Node reste invisible au composant Astro. (L145, 2026-12-30)
- avancer `TOOLS_SURVEYED_AT` exige un rapport `docs/veille-outils/<jour>.md` avec les tableaux des motifs et des empreintes. (L53, 2026-12-30)
- le build Astro doit partir de frontend, car la route anglaise recherche src/pages depuis le répertoire courant. (L144, 2026-12-30)
- Le champ `date` d’EtudeFraicheur indique la dernière mise à jour de l’étude, pas le jour de l’essai. (L146, 2026-12-30)
- `prochaineRevue('2026-12-30')` renvoie exactement le 29 janvier 2027, date supposée sans étude par le nouveau témoin. (L146, 2026-12-30)
