#!/usr/bin/env bash
# L155 — remesure la porte (build puis suite entière) en trois passages et applique la règle du plan.
# À lancer par le lead, ou un lot dont c'est la demande (trois passages, 25 min au plus), sur dark-blue calme, depuis la
# racine du dépôt : bash docs/mesures/l155/porte.sh. Dans tout autre lot, la suite entière est réservée à la porte de fin.
# lanceurs-porte : lead, lot-demandeur
set -uo pipefail
PLAFOND_US=300000000   # 5 min (L150)
SAUTES=1               # nombre de tests sautés relevé par L150 ; plus haut, des tests n'ont pas tourné
[ -x scripts/avec-node.sh ] && [ -d frontend ] || { echo "à lancer depuis la racine du dépôt" >&2; exit 2; }

charge() { cut -d' ' -f1-3 /proc/loadavg; }
maintenant() { echo "${EPOCHREALTIME//[!0-9]/}"; }   # microsecondes, sans le séparateur de la locale
secondes() { echo "$(($1 / 1000000)),$(($1 / 100000 % 10)) s"; }

# Fichiers où s'écrit la sortie du script (L159) : ses descripteurs 1 et 2 ; derrière un tube, la sortie du programme qui
# le lit, et tous les fichiers que tee écrit.
releve_en_cours() {
  local racine fd p f sources
  racine="$(git rev-parse --show-toplevel)"
  for fd in "/proc/$$/fd/1" "/proc/$$/fd/2"; do
    sources=("$fd")
    if [ -p "$fd" ]; then
      for p in /proc/[0-9]*; do
        [ "$p/fd/0" -ef "$fd" ] || continue
        if [ "$(cat "$p/comm" 2>/dev/null)" = tee ]; then sources+=("$p/fd/"*); else sources+=("$p/fd/1"); fi
      done
    fi
    find "${sources[@]}" -printf '%l\0' 2>/dev/null
  done | while IFS= read -r -d '' f; do printf '%s\0' "${f#"$racine"/}"; done
}

# Le code mesuré : fichiers modifiés depuis le commit de départ et fichiers non suivis, avec leur contenu (pas celui d'une
# copie de travail imbriquée) ; sauf .cadence/ (plan et suivi du lead).
commit="$(git rev-parse --short HEAD)"; base="$commit"
code_lu() {
  local -n lu="$1"; local f
  lu=()
  while IFS= read -r -d '' f; do
    lu["$f"]="$(printf '%s\0' "$f" | tar -c --no-recursion --null -T - --mtime=@0 2>/dev/null | sha256sum)"
  done < <(git diff --name-only -z "$base" -- . ':(exclude).cadence'
           git ls-files -oz --exclude-standard -- . ':(exclude).cadence')
}
# Un commit arrivé ou un fichier différent du départ, hors relevé en cours : tee peut n'ouvrir le sien qu'après le départ.
code_change() {
  local f r releve hors; local -A present
  code_lu present
  mapfile -d '' -t releve < <(releve_en_cours)
  hors=("${releve[@]/#/:(top,exclude,literal)}")
  [ -z "$(git rev-list "$base..HEAD" -- . ':(exclude).cadence' "${hors[@]}")" ] || return 0
  for f in "${!depart[@]}" "${!present[@]}"; do
    for r in "${releve[@]}"; do [ "$f" != "$r" ] || continue 2; done
    [ "${depart["$f"]-}" = "${present["$f"]-}" ] || return 0
  done
  return 1
}
declare -A depart; code_lu depart
if [ -p "/proc/$$/fd/1" ] || [ -p "/proc/$$/fd/2" ]; then sleep 1; fi   # tee a d'ordinaire ouvert son fichier
mapfile -d '' -t releve < <(releve_en_cours)
[ -z "$(git status --porcelain -- . "${releve[@]/#/:(top,exclude,literal)}")" ] || commit="$commit + modifications non commitées"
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
  ! code_change || refus="le code a changé pendant la mesure"
done

mediane="$(printf '%s\n' "${durees[@]}" | sort -n | sed -n 2p)"
echo "médiane : $(secondes "$mediane")"
if [ -n "$refus" ]; then echo "verdict : non concluant, $refus"; exit 1; fi
if [ "$mediane" -lt "$PLAFOND_US" ]; then echo "verdict : accepter la durée et clore"
else echo "verdict : ouvrir le chantier fusion, lecture de fichier et largeurs"; fi
