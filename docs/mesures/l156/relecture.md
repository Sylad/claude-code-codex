# L156 — contrôle avant de rendre (2026-12-31)

Lot : la revue de L153 (défaut 3) demandait que `frontend/tests/l153-rapport.test.mjs` lise le rapport enregistré en CRLF.
L153 est dans `main` (`ec8e02276`, lu quand `main` était à `2124456e2`).

## Essais ciblés (Node 22.23.5, suite entière non jouée)

- Commande de preuve de la revue : 5 tests sur 5 rouges avant, 6 sur 6 verts après.
- Nouveau test : rouge avec l'ancien lecteur, vert avec le nouveau ; rouge aussi si une seule des deux lignes changées
  (ouverture du bloc, découpage en lignes) revient en arrière.
- Tous les fichiers de `docs/mesures/l153/` servis en CRLF : 6 sur 6 verts.
- `l152-rapport-l150.test.mjs`, ses fichiers `.md` servis en CRLF : 3 sur 3 verts, sans changement.

## Relecture

Un sous-agent neuf (general-purpose), une seule passe. Reçu : la demande (`.cadence/contrats/L156.json`), la revue de
L153, le lot au plan et le diff `607c2439d..HEAD` à lire lui-même, sans résumé. Suite entière non jouée. Consigne : un
défaut, une commande qui le montre. Résultat : aucun défaut.

## Vu hors du lot, non touché

- `frontend/tests/lib/veille-outils.mjs` (L53), rapport de veille servi en CRLF : 19 tests sur 19 rouges
  (« section « Relevé » absente »). Même cause que le défaut 3, dans un lecteur de tableaux voulu strict.

## Après la porte

La porte refusait `l153-rapport.test.mjs` : deux `sonarjs/assertions-in-tests` (lignes 30 et 32), venues de L153 et absentes
de la base figée. Les deux tests disent maintenant leur assertion (`assert.doesNotThrow`) ; les contrôles n'ont pas changé.
