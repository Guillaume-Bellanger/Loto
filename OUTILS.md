# Catalogue d'outils

## Déjà actifs dans ce modèle

Ils s'installent à l'ouverture du projet dans Claude Code : accepte quand il te le propose.

| Outil | Domaine | Ce qu'il fait | Source |
|---|---|---|---|
| **Skillspector** + skill `skill-inspector` | Sécurité | Scanne un skill, un plugin ou un serveur MCP avant de l'installer. | NVIDIA |
| **security-guidance** | Sécurité | Alerte quand Claude écrit du code dangereux, relit le diff à la fin de chaque tour, cherche des clés et mots de passe dans chaque commit. | Anthropic |
| **modern-web-guidance** | Dev web | Guides à jour des équipes Chrome, Edge, Firefox et MDN : CSS moderne, performance, accessibilité, formulaires. Repère le code daté (`npx modern-web-guidance@latest legacy-scan .`). | Google Chrome |
| **frontend-design** | Design | Interfaces soignées et originales, qui évitent le « look IA » générique. | Anthropic |
| Skill `reecriture` | Texte | Réécrit, corrige ou adapte un texte en gardant faits, chiffres et citations. | Ce modèle |
| Skill `photos-sans-gps` + `scripts/nettoyer-photos.sh` | Vie privée | Retire le GPS (et avec `--perso` ton nom et les numéros de série) de copies de tes photos et vidéos avant publication. Demande ExifTool. | Ce modèle |

**Coût à connaître :** la relecture de security-guidance appelle un modèle Claude à la fin de chaque tour et à chaque commit. Elle consomme ton abonnement. Pour la couper dans un projet, mets `"security-guidance@claude-plugins-official": false` dans `.claude/settings.json`.

## À ajouter selon le projet

Pour en installer un, demande à Claude : « Installe le plugin X du catalogue ». Le garde-fou skills s'applique : scan d'abord, puis ton accord.
La commande sous-jacente est `/plugin install NOM@claude-plugins-official`, depuis le catalogue officiel d'Anthropic.

Les serveurs MCP ajoutent des outils au contexte de Claude à chaque session : n'active que ceux dont le projet a besoin.

### Dev web

| Plugin | Utilité | Compte requis |
|---|---|---|
| `chrome-devtools-mcp` | Claude pilote un Chrome : console, réseau, traces de performance. | Non |
| `playwright` | Tests de bout en bout, captures d'écran, remplissage de formulaires (Microsoft). | Non |
| `typescript-lsp` | Navigation et erreurs de type précises en TypeScript/JavaScript. | Non |
| `vercel` | Déploiements, logs, domaines Vercel. | Vercel |
| `supabase` | Base de données, auth, stockage Supabase. | Supabase |

### Dev applicatif

| Plugin | Utilité | Compte requis |
|---|---|---|
| `context7` | Documentation à jour des bibliothèques (évite le code basé sur de vieilles versions). Envoie tes requêtes de doc à un serveur Upstash. | Non (quota gratuit) |
| `pyright-lsp` | Vérification de types en Python. | Non |
| `expo` | Apps mobiles React Native avec Expo (skills officiels Expo). | Non |
| `feature-dev` | Démarche guidée pour développer une fonctionnalité : exploration, architecture, revue. | Non |
| `pr-review-toolkit` | Agents de relecture de pull requests (tests, erreurs, types). | Non |
| `commit-commands` | Commandes pour commit, push et création de PR. | Non |

### Sécurité

| Outil | Utilité | Compte requis |
|---|---|---|
| `/security-review` (intégré) | Revue de sécurité des changements en cours. Rien à installer. | Non |
| `claude-security` | Équipe d'agents qui cherchent les failles exploitables et vérifient chaque trouvaille. | Non |
| `semgrep` | Analyse statique de sécurité en temps réel. | Semgrep (gratuit) |
| `sonatype-guide` | Vulnérabilités des dépendances et versions sûres. | Sonatype |
| **BLA** (`npm i bla-agents`, github.com/qybaihe/bla) | **Seulement si tu distribues un logiciel** (app Electron, binaire, WASM) : ajoute des leurres contre les IA de rétro-ingénierie. Modifie tes fichiers de build : à tester sur une copie, jamais par défaut. | Non |

### Design

| Plugin | Utilité | Compte requis |
|---|---|---|
| `figma` | Lit tes maquettes Figma (composants, design tokens) pour les traduire en code. | Figma |
| `canva` | Crée et modifie des designs Canva. | Canva |

## Scans Skillspector des outils actifs (décembre 2026)

| Outil | Score brut | Verdict après relecture |
|---|---|---|
| frontend-design | 13/100, SAFE | **APPROVE.** Une alerte « don't apologize » : consigne de style de design, pas de contournement. |
| modern-web-guidance | 100/100, DO NOT INSTALL | **CAUTION acceptable.** Faux positifs : logos SVG sans script, mots « .env » et « no warnings » dans des guides. Point réel : exécute le paquet npm `modern-web-guidance@latest` (non figé) de Google. |
| security-guidance | 100/100, DO NOT INSTALL | **CAUTION acceptable.** C'est un scanner de sécurité : ses tests contiennent volontairement du code vulnérable et des noms de fichiers secrets. Comportement réel et documenté : envoie les diffs à `api.anthropic.com` pour la relecture. |

Ces scores bruts montrent pourquoi le garde-fou impose une relecture : Skillspector signale les outils de sécurité et de documentation qui *parlent* de dangers comme s'ils en étaient.
