begin;
select plan(13);

select tests.creer_membre('bureau7@test.fr', 'bureau', 'Alice') as bureau_id \gset
select tests.creer_membre('benevole7@test.fr', 'benevole', 'Bruno') as benevole_id \gset
select tests.creer_membre('autre7@test.fr', 'benevole', 'Chloé') as autre_id \gset
insert into public.evenements (nom, cartons_stock) values ('Recette', 100) returning id as ev \gset
update public.reglages set evenement_courant_id = :'ev';
insert into public.formules_cartons (nom, nb_cartons, prix_cents) values ('3 cartons', 3, 1000) returning id as f3 \gset
insert into public.produits (evenement_id, nom, categorie, prix_cents, stock)
values (:'ev', 'Coca', 'boissons', 150, 10) returning id as coca \gset

-- HelloAsso ------------------------------------------------------------------
select tests.se_connecter(:'benevole_id');
select public.enregistrer_vente(gen_random_uuid(), 'cartons', 'helloasso',
  jsonb_build_array(jsonb_build_object('formule_id', :'f3', 'quantite', 2))) as h1 \gset
select is((:'h1'::jsonb ->> 'total_cents')::int, 2000, 'une vente HelloAsso garde la valeur des cartons');
select throws_like(
  format('select public.enregistrer_vente(gen_random_uuid(), %L, %L, %L::jsonb)', 'buvette', 'helloasso',
    jsonb_build_array(jsonb_build_object('produit_id', :'coca', 'quantite', 1))),
  '%HelloAsso%', 'HelloAsso est refusé à la buvette'
);

-- Offert ---------------------------------------------------------------------
select public.enregistrer_vente(gen_random_uuid(), 'buvette', 'offert',
  jsonb_build_array(jsonb_build_object('produit_id', :'coca', 'quantite', 2))) as o1 \gset
select is((:'o1'::jsonb ->> 'total_cents')::int, 300, 'un article offert garde sa valeur au prix de vente');
select is((select stock from public.produits where id = :'coca'), 8, 'un article offert sort du stock');
select (public.enregistrer_vente(gen_random_uuid(), 'cartons', 'offert',
  jsonb_build_array(jsonb_build_object('formule_id', :'f3', 'quantite', 1))) ->> 'id') as o2 \gset
select ok(public.annuler_vente(:'o2'), 'un bénévole annule sa dernière vente offerte');
select is((select stock from public.produits where id = :'coca'), 8, 'l''annulation d''une vente de cartons ne touche pas la buvette');
select tests.se_deconnecter();

-- Stock de cartons -------------------------------------------------------------
select tests.se_connecter(:'autre_id');
select results_eq('select stock, sortis from public.cartons_restants()', $$ values (100, 6) $$,
  'un bénévole voit les cartons sortis par tous, sans les ventes annulées');
select public.enregistrer_vente(gen_random_uuid(), 'cartons', 'offert',
  jsonb_build_array(jsonb_build_object('formule_id', :'f3', 'quantite', 1)));
select results_eq('select stock, sortis from public.cartons_restants()', $$ values (100, 9) $$,
  'les cartons offerts sortent du stock');
update public.evenements set cartons_stock = 5 where id = :'ev';
select tests.se_deconnecter();
select is((select cartons_stock from public.evenements where id = :'ev'), 100, 'un bénévole ne change pas le stock de cartons');

select tests.se_connecter(:'bureau_id');
update public.evenements set cartons_stock = 150 where id = :'ev';
select results_eq('select stock, sortis from public.cartons_restants()', $$ values (150, 9) $$, 'le bureau règle le stock de cartons');
select tests.se_deconnecter();

set local role anon;
select throws_ok('select * from public.cartons_restants()', '42501', null, 'un visiteur non connecté ne lit pas le stock');
reset role;

-- Repas ------------------------------------------------------------------------
insert into public.menus_repas (evenement_id, nom, prix_cents) values (:'ev', 'Adulte', 1500) returning id as adulte \gset
select tests.se_connecter(:'bureau_id');
select throws_like(
  format('select public.enregistrer_reservation(null, %L, null, null, %L::jsonb, true, %L, null)', 'Famille', jsonb_build_array(jsonb_build_object('menu_id', :'adulte', 'quantite', 1)), 'offert'),
  '%offert%', 'un repas ne peut pas être noté offert'
);
select lives_ok(
  format('select public.enregistrer_reservation(null, %L, null, null, %L::jsonb, true, %L, null)', 'Famille HelloAsso', jsonb_build_array(jsonb_build_object('menu_id', :'adulte', 'quantite', 2)), 'helloasso'),
  'un repas peut être payé par HelloAsso'
);
select tests.se_deconnecter();

select * from finish();
rollback;
