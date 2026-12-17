#!/usr/bin/env bash
# Retire la localisation (GPS, ville, pays…) des photos et vidéos avant de les publier.
# Option --perso : retire aussi ton nom et les numéros de série de l'appareil.
# Les originaux ne sont jamais modifiés : les copies nettoyées vont dans un autre dossier.
# Le reste des métadonnées (date, réglages, droits d'auteur, provenance C2PA) est conservé.
#
# Usage : scripts/nettoyer-photos.sh [--perso] [-o DOSSIER_SORTIE] FICHIER_OU_DOSSIER...
set -euo pipefail

OUT="photos-nettoyees"
PERSO=0
ARGS=()

while [[ $# -gt 0 ]]; do
  case "$1" in
    --perso) PERSO=1; shift ;;
    -o) OUT="$2"; shift 2 ;;
    -h|--help) sed -n '2,8p' "$0"; exit 0 ;;
    *) ARGS+=("$1"); shift ;;
  esac
done

if [[ ${#ARGS[@]} -eq 0 ]]; then
  echo "Indique au moins une photo ou un dossier. Aide : $0 --help"
  exit 1
fi

if ! command -v exiftool >/dev/null 2>&1; then
  echo "ExifTool est manquant. Pour l'installer :"
  echo "  Mac     : brew install exiftool"
  echo "  Linux   : sudo apt install libimage-exiftool-perl"
  echo "  Windows : https://exiftool.org (puis relance depuis Git Bash)"
  exit 1
fi

# Localisation : coordonnées GPS (EXIF, XMP, vidéos) et lieux écrits en clair.
TAGS=(
  "-gps*="
  "-xmp-exif:all="
  "-xmp-photoshop:City=" "-xmp-photoshop:State=" "-xmp-photoshop:Country="
  "-xmp-iptcCore:Location=" "-xmp-iptcCore:CountryCode="
  "-xmp-iptcExt:LocationCreated=" "-xmp-iptcExt:LocationShown="
  "-iptc:City=" "-iptc:Sub-location=" "-iptc:Province-State="
  "-iptc:Country-PrimaryLocationName=" "-iptc:Country-PrimaryLocationCode="
)

# Identité : nom de l'auteur ou du propriétaire, numéros de série.
if [[ $PERSO -eq 1 ]]; then
  TAGS+=(
    "-Artist=" "-xmp-dc:Creator=" "-iptc:By-line="
    "-OwnerName=" "-CameraOwnerName="
    "-*SerialNumber*="
  )
fi

mkdir -p "$OUT"
OUT_ABS=$(cd "$OUT" && pwd)
EXTS=(-ext jpg -ext jpeg -ext heic -ext heif -ext png -ext tif -ext tiff -ext webp -ext dng -ext mp4 -ext mov)
ERREURS=""

for src in "${ARGS[@]}"; do
  if [[ -d "$src" ]]; then
    # Dossier : on garde ses sous-dossiers dans la copie (évite les doublons de noms).
    nom=$(basename "$(cd "$src" && pwd)")
    ERREURS+=$(cd "$src" && exiftool -r -P -m -q -q "${EXTS[@]}" "${TAGS[@]}" \
      -o "$OUT_ABS/$nom/%d" . 2>&1 || true)
  elif [[ -f "$src" ]]; then
    ERREURS+=$(exiftool -P -m -q -q "${TAGS[@]}" -o "$OUT_ABS/" "$src" 2>&1 || true)
  else
    ERREURS+="Introuvable : $src"$'\n'
  fi
done

echo "Copies nettoyées dans : $OUT/"
echo

if [[ -n "$ERREURS" ]]; then
  echo "Attention, certains fichiers n'ont pas été traités :"
  echo "$ERREURS"
  echo
fi

# Vérification : plus aucune trace de position dans les copies.
RESTE=$(exiftool -r -a -s -G1 -gps* -xmp-photoshop:City -xmp-photoshop:Country \
  -iptc:City -iptc:Country-PrimaryLocationName -xmp-iptcCore:Location "$OUT" 2>/dev/null \
  | grep -vE '^(=+|[[:space:]]*[0-9]+ (image )?files? read|[[:space:]]*[0-9]+ directories scanned)' \
  | grep -v '^$' || true)

if [[ -z "$RESTE" ]]; then
  echo "Vérifié : aucune donnée de localisation dans les copies."
else
  echo "Attention, il reste des données de localisation :"
  echo "$RESTE"
  exit 2
fi

echo "Note : sur une image signée C2PA, la signature ne sera plus valide après nettoyage"
echo "(la provenance reste visible, mais signalée comme modifiée)."
