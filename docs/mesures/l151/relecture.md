# L151 — relecture avant de rendre (2026-12-31)

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L151.json`) et le diff
`727707194..HEAD` à lire lui-même, sans résumé de l'auteur. Consigne : contrôler chaque critère et chaque point,
rendre chaque défaut avec une commande jouée.

- **0 défaut trouvé**, donc 0 corrigé.
- Huit fichiers rejoués avec un cache de navigateurs vide : les cinq qui ouvrent un navigateur échouent (code 1), aucun
  test sauté faute de Chromium ; les trois autres n'en ouvrent pas et passent.
- Commande d'installation jouée pour de vrai vers un cache temporaire : 1260 installé, `l25-surtitre-accueil` passe.
- Observation hors du diff : `l134-date-longue-320` rouge une fois sous charge (`apres.txt`), vert rejoué seul. Cause
  non cherchée.
