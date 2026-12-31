#!/usr/bin/env bash
# L155 — remesure la porte (build puis suite entière) en trois passages et applique la règle du plan.
# À lancer par le lead, depuis la racine du dépôt principal, sur dark-blue calme : bash docs/mesures/l155/porte.sh
# Jamais dans une session de lot : la suite entière y est réservée à la porte de fin.
set -uo pipefail
PLAFOND_US=300000000   # 5 min (L150)
SAUTES=1               # nombre de tests sautés relevé par L150 ; plus haut, des tests n'ont pas tourné
[ -x scripts/avec-node.sh ] && [ -d frontend ] || { echo "à lancer depuis la racine du dépôt" >&2; exit 2; }

charge() { cut -d' ' -f1-3 /proc/loadavg; }
maintenant() { echo "${EPOCHREALTIME//[!0-9]/}"; }   # microsecondes, sans le séparateur de la locale
secondes() { echo "$(($1 / 1000000)),$(($1 / 100000 % 10)) s"; }

# Le code mesuré : commits arrivés et écart depuis le départ, contenu des fichiers non suivis (pas celui d'une copie de
# travail imbriquée) ; sauf .cadence/ (plan et suivi du lead).
commit="$(git rev-parse --short HEAD)"; base="$commit"
code_lu() {
  { git rev-list "$base..HEAD" -- . ':(exclude).cadence'
    git diff "$base" -- . ':(exclude).cadence'
    git ls-files -oz --exclude-standard -- . ':(exclude).cadence' | tar -c --no-recursion --null -T - --mtime=@0; } | sha256sum
}
depart="$(code_lu)"
[ -z "$(git status --porcelain)" ] || commit="$commit + modifications non commitées"
echo "date : $(date '+%F %T')"
echo "machine : $(hostname), $(nproc) cœurs ; node $(scripts/avec-node.sh node --version) ; commit $commit"
sortie="$(mktemp)"; trap 'rm -f "$sortie"' EXIT
durees=(); refus=""
for passage in 1 2 3; do
  avant="$(charge)"; debut="$(maintenant)"
  (cd frontend && ../scripts/avec-node.sh npx astro build && ../scripts/avec-node.sh npm test) >"$sortie" 2>&1
  code=$?
  duree=$(($(maintenant) - debut)); durees+=("$duree")
  # Résumé de node --test : « # skipped 1 » (sortie redirigée) ou « ℹ skipped 1 » (terminal).
  sautes="$(sed -nE 's/^(#|ℹ) skipped ([0-9]+)$/\2/p' "$sortie" | tail -1)"
  echo "passage $passage : $(secondes "$duree") ; code $code ; sautés ${sautes:-inconnu} ; charge $avant -> $(charge)"
  if [ "$code" != 0 ] || [ "$sautes" != "$SAUTES" ]; then
    refus="un passage est rouge ou n'a pas $SAUTES test sauté"
    grep -E '^(not ok|✖) ' "$sortie" | head -20
  fi
  # main avance : un commit de plan seul ne gêne pas, mais les trois passages doivent porter sur le même code.
  [ "$(code_lu)" = "$depart" ] || refus="le code a changé pendant la mesure"
done

mediane="$(printf '%s\n' "${durees[@]}" | sort -n | sed -n 2p)"
echo "médiane : $(secondes "$mediane")"
if [ -n "$refus" ]; then echo "verdict : non concluant, $refus"; exit 1; fi
if [ "$mediane" -lt "$PLAFOND_US" ]; then echo "verdict : accepter la durée et clore"
else echo "verdict : ouvrir le chantier fusion, lecture de fichier et largeurs"; fi
