# Mise en route

## En local (développement)

1. Docker doit tourner.
2. `npm install`
3. `npm run db:start` : lance Supabase en local et applique les migrations de `supabase/migrations/`.
4. `npx supabase status` affiche l'URL, la clé publique et la clé secrète locales. Recopie-les dans un fichier `.env.local` (modèle : `.env.example`).
5. `npm run dev`, puis ouvre http://localhost:3000.
6. Première invitation (bureau) :
   `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "select public.creer_invitation_initiale()"`
   puis ouvre http://localhost:3000/invitation/LE_TOKEN.
7. Les mails (codes de connexion) arrivent dans Mailpit : http://127.0.0.1:54324.

## En ligne (Supabase + Vercel, gratuits)

### Supabase
1. Crée un projet (région Europe, par exemple Paris ou Francfort).
2. Applique les migrations : `npx supabase link --project-ref TON_REF` puis `npx supabase db push`.
3. **Authentication > Sign In / Providers** : laisse Email activé, **désactive « Allow new users to sign up »**. Les comptes sont créés uniquement par les invitations.
4. **Authentication > Emails > Templates > Magic Link** : remplace le contenu par celui de `supabase/templates/code-connexion.html` (il affiche le code `{{ .Token }}`), sujet « Votre code de connexion ».
5. **SMTP (obligatoire)** : le serveur mail intégré n'envoie qu'aux membres de l'équipe Supabase, 2 mails par heure. Crée un compte gratuit Brevo (300 mails par jour) ou Resend, puis renseigne-le dans **Authentication > Emails > SMTP Settings**.
6. **Authentication > URL Configuration** : Site URL = l'adresse Vercel.
7. Première invitation : dans **SQL Editor**, lance `select public.creer_invitation_initiale();` et ouvre `https://TON-SITE/invitation/LE_TOKEN`.

### Vercel
1. Importe le dépôt GitHub.
2. Variables d'environnement : celles de `.env.example` (la clé secrète dans `SUPABASE_SECRET_KEY`, jamais en `NEXT_PUBLIC_`).

### GitHub
- Secrets Actions `SUPABASE_URL` et `SUPABASE_PUBLISHABLE_KEY` pour `keepalive.yml` (appel tous les 3 jours).
- GitHub suspend les workflows planifiés après 60 jours sans activité sur le dépôt : relance-le à la main (onglet Actions) si besoin.

## Données de démonstration

- Ajouter : `npm run demo:ajouter` (base locale) ou, en ligne, coller `supabase/demo/ajouter.sql` dans l'éditeur SQL de Supabase.
- Supprimer : `npm run demo:supprimer`, ou `supabase/demo/supprimer.sql`. Seules les données marquées « démo » sont effacées.
- Pour viser une autre base : `DATABASE_URL=... npm run demo:ajouter`.

## Le jour J (tombola)

1. Bureau : **Impression**, filtre « Pas encore imprimées », Imprimer (à 100 %), découper, puis **Marquer comme imprimées**.
2. Glisser un papier par enveloppe. Garder la **liste de contrôle** au bureau, pas sur le stand.
3. Au stand : **Remise des lots**, scanner le QR ou taper le code. Le lot ne peut être remis qu'une fois.
4. Une remise faite par erreur peut être annulée par le bureau (fonction `annuler_remise`, écran à venir).

## Préparer le loto

1. Bureau : **Réglages**, section « Formules de cartons » : une formule par bouton de caisse (nom, nombre de cartons, prix). Une formule désactivée disparaît de la caisse sans toucher aux ventes passées.
2. **Récompenses** : saisir les lots avec « Loto » comme jeu.
3. **Loto** : créer les parties, puis dans chaque partie affecter les lots par rang (quine, double quine, carton plein). Un lot en plusieurs exemplaires peut servir dans plusieurs parties.
4. **Imprimer le programme** depuis l'écran Loto, si besoin.

## Le jour J (loto)

1. Caisse : **Loto**, puis **Vente des cartons**. Toucher les formules, puis CB, Espèces (avec la monnaie à rendre) ou Chèque.
2. Si le réseau tombe, continuer à vendre : le badge passe à « Hors ligne, N en attente » et les ventes partent seules au retour du réseau, sans doublon. Ne pas fermer l'onglet ni se déconnecter tant qu'il reste des ventes en attente.
3. Une erreur de caisse : **Annuler la dernière** (un bénévole peut annuler sa dernière vente de moins de 15 minutes ; au-delà, le bureau).
4. Annonceur : **Loto**, puis **Jour J**. Les lots de la partie en cours s'affichent ; toucher **Remis** à la remise (nom du gagnant facultatif), puis **Partie terminée, passer à la suivante**.
5. Le **tableau de bord** donne les recettes des cartons par moyen de paiement et le nombre de lots remis.

## Préparer la buvette et le repas

1. Bureau : **Buvette**, « Ajouter un produit » : nom, catégorie (couleur à la caisse), prix. Pour suivre le stock, saisir un stock de départ ; le seuil d'alerte et le stock prévu servent à la **liste de courses**.
2. Pour un menu (ex. sandwich + boisson) : créer le produit, puis dans sa fiche, section Composition, ajouter ses produits. La vente du menu décompte leur stock.
3. Après les courses, n'importe quel membre saisit les entrées (« Ajouter (courses) ») ou un comptage (« Stock compté »).
4. **Repas** : créer les menus (Adulte, Enfant…), puis les réservations. Téléphone, mail et notes ne sont visibles que par le bureau.

## Le jour J (buvette et repas)

1. **Buvette**, puis **Ouvrir la caisse** : même fonctionnement que la caisse des cartons, hors ligne compris. Le stock restant s'affiche sur chaque bouton.
2. **Repas**, puis **Accueil des convives** : chercher le nom, toucher **Arrivé**. Si le repas n'est pas payé, choisir CB, Espèces ou Chèque (le nom de la personne qui encaisse est noté), ou « Arrivé, paiement plus tard ».
3. Le **tableau de bord** donne les recettes de la buvette, les produits en stock bas, les couverts arrivés et ce qui reste à encaisser.

## Le bilan (fin de soirée)

1. Bureau : **Bilan**, « Chiffres de fin de soirée » : saisir le nombre d'enveloppes vendues et, seulement si une partie du loto a été encaissée hors de la caisse de l'app (logiciel de loto, papier), ce montant.
2. L'écran donne les recettes par source (tombola, loto, buvette, repas), par mode de paiement, les repas encore à encaisser et la valeur des lots distribués.
3. Trois exports CSV pour le trésorier : le bilan, le détail des ventes (cartons et buvette) et le détail des repas (sans téléphone ni mail). Ils s'ouvrent dans Excel ou LibreOffice (séparateur point-virgule).
