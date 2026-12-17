#!/usr/bin/env bash
# Installe Skillspector (NVIDIA) pour le garde-fou skills. Mac et Linux.
# Chaque installation demande ton accord.
set -euo pipefail

ask() {
  read -r -p "$1 [o/N] " r
  [[ "$r" =~ ^[oOyY]$ ]]
}

if ! command -v git >/dev/null 2>&1; then
  echo "Git est manquant : installe-le d'abord (https://git-scm.com/downloads)."
  exit 1
fi

if ! command -v uv >/dev/null 2>&1; then
  echo "uv (l'outil d'installation d'Astral) est manquant."
  if ask "L'installer depuis le site officiel d'Astral (https://astral.sh/uv/install.sh) ?"; then
    curl -LsSf https://astral.sh/uv/install.sh | sh
    export PATH="$HOME/.local/bin:$PATH"
  else
    echo "Annulé. Doc : https://docs.astral.sh/uv/getting-started/installation/"
    exit 1
  fi
fi

if command -v skillspector >/dev/null 2>&1; then
  echo "Skillspector est déjà installé : $(skillspector --version)"
  if ask "Le mettre à jour ?"; then
    uv tool upgrade skillspector
  fi
else
  if ask "Installer Skillspector avec l'option MCP depuis github.com/NVIDIA/skillspector ?"; then
    uv tool install --python 3.13 'skillspector[mcp] @ git+https://github.com/NVIDIA/skillspector.git'
    uv tool update-shell || true
  else
    echo "Annulé."
    exit 1
  fi
fi

echo
echo "Vérification :"
skillspector --version || echo "Commande introuvable : ferme et rouvre le terminal, puis relance 'skillspector --version'."
echo
echo "Relance Claude Code dans ce projet, accepte le serveur MCP 'skillspector', puis tape /mcp pour vérifier qu'il est connecté."
