# Modèle de projet Claude Code

Point de départ pour tout nouveau projet : la configuration Claude Code et le garde-fou de sécurité sont déjà en place.

## Ce qu'il contient

| Fichier | Rôle |
|---|---|
| `CLAUDE.md` | Les consignes que Claude lit à chaque session : façon de travailler, secrets, **garde-fou skills**. La section « Le projet » est à compléter. |
| `.claude/settings.json` | Interdit à Claude de lire `.env`, les clés et `~/.ssh` ; demande ton accord avant `git push`, `curl` et `wget` ; rappelle au démarrage si Skillspector manque ; active les plugins modern-web-guidance (Google), frontend-design et security-guidance (Anthropic). |
| `OUTILS.md` | Le catalogue : outils actifs, outils à ajouter selon le projet (web, applicatif, sécurité, design) et résultats des scans. |
| `.mcp.json` | Branche le serveur MCP Skillspector (outil `scan_skill`). |
| `.claude/skills/skill-inspector/` | Le skill officiel de NVIDIA pour juger un skill avant de l'installer (licence Apache 2.0). |
| `.claude/skills/reecriture/` | Réécrire, corriger ou adapter un texte sans changer les faits. |
| `.claude/skills/photos-sans-gps/` + `scripts/nettoyer-photos.sh` | Retirer la position GPS (et en option ton nom) des photos avant de les publier. Exemple : `scripts/nettoyer-photos.sh --perso mes-photos/`. |
| `.github/workflows/secrets-scan.yml` | Sur GitHub, cherche des secrets (clés, tokens) à chaque push, avec Gitleaks. |
| `scripts/setup.sh` / `scripts/setup.ps1` | Installe uv et Skillspector, en demandant ton accord à chaque étape. |
| `.gitignore`, `.env.example` | Les secrets restent hors de Git. |

## Utilisation

### 1. Une seule fois : en faire un modèle GitHub

1. Pousse ce dossier dans un dépôt GitHub (par exemple `claude-project-template`).
2. Sur GitHub : **Settings → General → coche « Template repository »**.

### 2. À chaque nouveau projet

1. Sur la page du modèle : **Use this template → Create a new repository**.
2. Clone le nouveau dépôt sur ton ordinateur.
3. Première fois sur cet ordinateur seulement : lance `scripts/setup.sh` (Mac/Linux) ou `scripts/setup.ps1` (Windows).
4. Ouvre Claude Code dans le dossier. Il te demande d'approuver le serveur MCP `skillspector` et d'installer les plugins du projet : accepte. modern-web-guidance demande Node.js 22 ou plus.
5. Remplis la section « Le projet » de `CLAUDE.md`, ou demande à Claude de le faire après avoir regardé le code.

### Vérifier que tout marche

- `/mcp` : `skillspector` doit être connecté.
- `/memory` : `CLAUDE.md` doit apparaître.
- Demande à Claude : « Quelle est ta règle pour installer un skill ? »

## Limites

- Le garde-fou est une **consigne** que Claude suit, pas un verrou. Un dossier copié à la main dans `.claude/skills/` n'est scanné par personne.
- Skillspector s'installe une fois **par ordinateur** (ce n'est pas du code du projet). Sans lui, Claude fait seulement une relecture manuelle.
- Dans une session Claude Code cloud, Skillspector n'est pas installé d'office : demande à Claude de lancer `scripts/setup.sh`.
- Sous Windows, le rappel de démarrage suppose que Claude Code utilise Git Bash (le cas par défaut).
- `CLAUDE.md` est partagé avec ton équipe via Git. Pour des consignes perso à un projet, utilise `CLAUDE.local.md` (ignoré par Git).
