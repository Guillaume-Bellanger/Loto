-- Module 4 : bilan. Recettes du loto encaissées hors de l'app (logiciel de loto, ventes sur papier),
-- saisies par le bureau en fin de soirée. Elles s'ajoutent aux ventes de cartons faites avec la caisse de l'app.
alter table public.evenements
  add column loto_hors_app_cents integer check (loto_hors_app_cents >= 0);

comment on column public.evenements.enveloppes_vendues is 'Nombre d''enveloppes vendues, saisi par le bureau en fin de soirée.';
comment on column public.evenements.loto_hors_app_cents is 'Recettes du loto encaissées hors de la caisse de l''app, saisies par le bureau.';
