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
