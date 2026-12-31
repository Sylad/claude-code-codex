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

# Fichiers où s'écrit la sortie du script (L159), un motif git par fichier : ses descripteurs 1 et 2, ou, derrière
# un tube, ce que le programme qui le lit a ouvert en écriture (tee). Relu à chaque lecture du code.
releve_en_cours() {
  local racine fd p f sources
  racine="$(git rev-parse --show-toplevel)"
  for fd in "/proc/$$/fd/1" "/proc/$$/fd/2"; do
    sources=("$fd")
    if [ -p "$fd" ]; then
      for p in /proc/[0-9]*/fd; do [ "$p/0" -ef "$fd" ] && sources+=("$p"); done
    fi
    find "${sources[@]}" -maxdepth 1 -perm -200 -printf '%l\0' 2>/dev/null
  done | while IFS= read -r -d '' f; do
    printf ':(top,exclude,literal)%s\0' "${f#"$racine"/}"   # hors du dépôt, le motif ne désigne rien
  done
}

# Le code mesuré : commits arrivés et écart depuis le départ, contenu des fichiers non suivis (pas celui d'une copie de
# travail imbriquée) ; sauf .cadence/ (plan et suivi du lead) et le relevé en cours.
commit="$(git rev-parse --short HEAD)"; base="$commit"
code_lu() {
  local hors
  mapfile -d '' -t hors < <(releve_en_cours)
  hors+=(':(exclude).cadence')
  { git rev-list "$base..HEAD" -- . "${hors[@]}"
    git diff "$base" -- . "${hors[@]}"
    git ls-files -oz --exclude-standard -- . "${hors[@]}" | tar -c --no-recursion --null -T - --mtime=@0; } | sha256sum
}
if [ -p "/proc/$$/fd/1" ] || [ -p "/proc/$$/fd/2" ]; then sleep 1; fi   # laisser tee ouvrir son fichier
depart="$(code_lu)"
mapfile -d '' -t releve < <(releve_en_cours)
[ -z "$(git status --porcelain -- . "${releve[@]}")" ] || commit="$commit + modifications non commitées"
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
