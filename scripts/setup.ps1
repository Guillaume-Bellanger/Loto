# Installe Skillspector (NVIDIA) pour le garde-fou skills. Windows (PowerShell).
# Chaque installation demande ton accord.
$ErrorActionPreference = "Stop"

function Ask($question) {
    $r = Read-Host "$question [o/N]"
    return $r -match '^[oOyY]$'
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "Git est manquant : installe-le d'abord (https://git-scm.com/downloads)."
    exit 1
}

if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    Write-Host "uv (l'outil d'installation d'Astral) est manquant."
    if (Ask "L'installer depuis le site officiel d'Astral (https://astral.sh/uv/install.ps1) ?") {
        powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
        $env:Path = "$env:USERPROFILE\.local\bin;$env:Path"
    } else {
        Write-Host "Annulé. Doc : https://docs.astral.sh/uv/getting-started/installation/"
        exit 1
    }
}

if (Get-Command skillspector -ErrorAction SilentlyContinue) {
    Write-Host "Skillspector est déjà installé : $(skillspector --version)"
    if (Ask "Le mettre à jour ?") { uv tool upgrade skillspector }
} else {
    if (Ask "Installer Skillspector avec l'option MCP depuis github.com/NVIDIA/skillspector ?") {
        uv tool install --python 3.13 'skillspector[mcp] @ git+https://github.com/NVIDIA/skillspector.git'
        uv tool update-shell
    } else {
        Write-Host "Annulé."
        exit 1
    }
}

Write-Host ""
Write-Host "Ferme et rouvre le terminal, puis vérifie avec : skillspector --version"
Write-Host "Relance Claude Code dans ce projet, accepte le serveur MCP 'skillspector', puis tape /mcp pour vérifier qu'il est connecté."
