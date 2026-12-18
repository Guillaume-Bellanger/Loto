begin;
select plan(42);

-- Préparation -----------------------------------------------------------
select tests.creer_membre('bureau5@test.fr', 'bureau', 'Alice') as bureau_id \gset
select tests.creer_membre('benevole5@test.fr', 'benevole', 'Bruno') as benevole_id \gset

insert into public.evenements (nom) values ('Buvette test') returning id as ev \gset
insert into public.evenements (nom) values ('Autre fête') returning id as autre_ev \gset
update public.reglages set evenement_courant_id = :'ev';

insert into public.produits (evenement_id, nom, categorie, prix_cents, stock, seuil_alerte, stock_prevu)
values (:'ev', 'Coca', 'boissons', 150, 24, 6, 48) returning id as coca \gset
insert into public.produits (evenement_id, nom, categorie, prix_cents, stock)
values (:'ev', 'Sandwich', 'sale', 350, 10) returning id as sandwich \gset
insert into public.produits (evenement_id, nom, categorie, prix_cents)
values (:'ev', 'Café', 'boissons', 100) returning id as cafe \gset
insert into public.produits (evenement_id, nom, categorie, prix_cents)
values (:'ev', 'Menu sandwich + boisson', 'repas', 450) returning id as menu \gset
insert into public.produits (evenement_id, nom, categorie, prix_cents, stock)
values (:'autre_ev', 'Bière', 'boissons', 250, 10) returning id as biere \gset

insert into public.produit_composants (produit_id, composant_id) values (:'menu', :'sandwich'), (:'menu', :'coca');

-- Composition ------------------------------------------------------------
select throws_like(
  format('insert into public.produit_composants (produit_id, composant_id) values (%L, %L)', :'menu', :'biere'),
  '%même événement%', 'un composant vient du même événement'
);
select throws_like(
  format('insert into public.produit_composants (produit_id, composant_id) values (%L, %L)', :'cafe', :'menu'),
  '%produit composé%', 'pas de composition sur deux niveaux'
);

-- Droits sur les produits -------------------------------------------------
select tests.se_connecter(:'benevole_id');
select is((select count(*)::int from public.produits where evenement_id = :'ev'), 4, 'un bénévole lit les produits');
select throws_ok(
  format('insert into public.produits (evenement_id, nom, prix_cents) values (%L, %L, 100)', :'ev', 'Pirate'),
  '42501', null, 'un bénévole ne crée pas de produit'
);
update public.produits set prix_cents = 1 where id = :'coca';
select tests.se_deconnecter();
select is((select prix_cents from public.produits where id = :'coca'), 150, 'un bénévole ne change pas un prix');

-- Ventes de la buvette ---------------------------------------------------
select tests.se_connecter(:'benevole_id');
select gen_random_uuid() as c1 \gset
select public.enregistrer_vente(
  :'c1', 'buvette', 'especes',
  jsonb_build_array(
    jsonb_build_object('produit_id', :'coca', 'quantite', 2, 'prix_cents', 1),
    jsonb_build_object('produit_id', :'menu', 'quantite', 1),
    jsonb_build_object('produit_id', :'cafe', 'quantite', 3)
  )
) as v1 \gset
select is((:'v1'::jsonb ->> 'total_cents')::int, 2*150 + 450 + 3*100, 'le total de la buvette utilise les prix de la base');
select is((select stock from public.produits where id = :'coca'), 24 - 2 - 1, 'le stock de Coca baisse, menu compris');
select is((select stock from public.produits where id = :'sandwich'), 9, 'le menu décompte son sandwich');
select is((select stock from public.produits where id = :'cafe'), null::int, 'un produit sans suivi de stock reste sans stock');
select is((select stock from public.produits where id = :'menu'), null::int, 'le menu lui-même n''a pas de stock');

-- Rejeu depuis la file hors ligne
select is(
  (public.enregistrer_vente(:'c1', 'buvette', 'especes', jsonb_build_array(jsonb_build_object('produit_id', :'coca', 'quantite', 2))) ->> 'deja_enregistree')::boolean,
  true, 'une vente buvette rejouée est reconnue'
);
select is((select stock from public.produits where id = :'coca'), 21, 'une vente rejouée ne décompte pas deux fois le stock');
select is((select count(*)::int from public.ventes where client_id = :'c1'), 1, 'une vente buvette rejouée n''est pas comptée deux fois');

select throws_like(
  format('select public.enregistrer_vente(gen_random_uuid(), %L, %L, %L::jsonb)', 'buvette', 'cb', jsonb_build_array(jsonb_build_object('produit_id', :'biere', 'quantite', 1))),
  '%Produit inconnu%', 'un produit d''un autre événement est refusé'
);
select throws_like(
  format('select public.enregistrer_vente(gen_random_uuid(), %L, %L, %L::jsonb)', 'buvette', 'cb', jsonb_build_array(jsonb_build_object('formule_id', gen_random_uuid(), 'quantite', 1))),
  '%Produit inconnu%', 'une formule de cartons n''est pas un produit'
);

-- Le stock peut passer sous zéro : une vente n'est jamais bloquée.
select gen_random_uuid() as c2 \gset
select (public.enregistrer_vente(:'c2', 'buvette', 'cb', jsonb_build_array(jsonb_build_object('produit_id', :'sandwich', 'quantite', 12))) ->> 'id') as v2 \gset
select is((select stock from public.produits where id = :'sandwich'), -3, 'le stock peut devenir négatif');

-- Annulation : le stock revient
select is(public.annuler_vente(:'v2'), true, 'le bénévole annule sa dernière vente');
select is((select stock from public.produits where id = :'sandwich'), 9, 'l''annulation remet le stock');
select is((select count(*)::int from public.mouvements_stock where vente_id = :'v2'), 2, 'vente et annulation sont dans le journal du stock');

-- Entrées et corrections de stock
select is(public.mouvement_stock(:'coca', 24, 'entree'), 45, 'une entrée de stock s''ajoute');
select is(public.mouvement_stock(:'coca', 40, 'correction'), 40, 'une correction fixe le stock compté');
select is(public.mouvement_stock(:'cafe', 50, 'entree'), 50, 'une entrée démarre le suivi d''un produit sans stock');
select throws_like(
  format('select public.mouvement_stock(%L, 5, %L)', :'menu', 'entree'),
  '%composants%', 'pas de stock sur un produit composé'
);
select throws_like(
  format('select public.mouvement_stock(%L, 5, %L)', :'coca', 'vente'),
  '%non autorisé%', 'un membre ne fabrique pas de mouvement de vente'
);
select throws_like(
  format('select public.mouvement_stock(%L, 5, %L)', :'biere', 'entree'),
  '%introuvable%', 'pas de mouvement sur un autre événement'
);
select throws_ok(
  format('insert into public.mouvements_stock (produit_id, delta, motif) values (%L, 100, %L)', :'coca', 'entree'),
  '42501', null, 'le journal du stock ne s''écrit pas directement'
);
select tests.se_deconnecter();

-- Repas -------------------------------------------------------------------
insert into public.menus_repas (evenement_id, nom, prix_cents) values (:'ev', 'Adulte', 1500) returning id as adulte \gset
insert into public.menus_repas (evenement_id, nom, prix_cents) values (:'ev', 'Enfant', 800) returning id as enfant \gset

select tests.se_connecter(:'bureau_id');
select public.enregistrer_reservation(
  null, 'Famille Martin', '06 00 00 00 00', 'martin@exemple.fr',
  jsonb_build_array(jsonb_build_object('menu_id', :'adulte', 'quantite', 2), jsonb_build_object('menu_id', :'enfant', 'quantite', 3)),
  false, null, 'Une allergie aux noix'
) as resa \gset
select results_eq(
  format('select couverts, montant_cents from public.reservations where id = %L', :'resa'),
  $$ values (5, 2*1500 + 3*800) $$,
  'couverts et montant calculés à partir des menus'
);
select throws_like(
  $$ select public.enregistrer_reservation(null, 'Vide', null, null, '[]'::jsonb, false, null, null) $$,
  '%au moins un couvert%', 'une réservation sans couvert est refusée'
);
select throws_like(
  format('select public.enregistrer_reservation(null, %L, null, null, %L::jsonb, true, null, null)', 'Dupont', jsonb_build_array(jsonb_build_object('menu_id', :'adulte', 'quantite', 1))),
  '%mode de paiement%', 'payé sans mode de paiement est refusé'
);
select tests.se_deconnecter();

-- Le bénévole : ni réservations ni coordonnées, mais la liste d'arrivée.
select tests.se_connecter(:'benevole_id');
select is((select count(*)::int from public.reservations), 0, 'un bénévole ne lit pas les réservations');
select is((select count(*)::int from public.reservation_lignes), 0, 'un bénévole ne lit pas le détail des réservations');
select throws_like(
  format('select public.enregistrer_reservation(null, %L, null, null, %L::jsonb, false, null, null)', 'Pirate', jsonb_build_array(jsonb_build_object('menu_id', :'adulte', 'quantite', 1))),
  '%Accès refusé%', 'un bénévole ne crée pas de réservation'
);
select results_eq(
  'select nom, couverts, menus, paye, arrive from public.liste_arrivees()',
  $$ values ('Famille Martin'::text, 5, '2 Adulte, 3 Enfant'::text, false, false) $$,
  'la liste d''arrivée donne nom, couverts et menus'
);
select is(
  (select count(*)::int from pg_proc, unnest(proargnames) as a(nom)
    where proname = 'liste_arrivees' and pronamespace = 'public'::regnamespace and a.nom in ('telephone', 'email', 'notes')),
  0, 'la liste d''arrivée ne contient ni téléphone, ni mail, ni notes'
);
select throws_like(
  format('select public.pointer_arrivee(%L, false, %L)', :'resa', 'especes'),
  '%pointage de l''arrivée%', 'pas de paiement sans pointer l''arrivée'
);
select is(public.pointer_arrivee(:'resa', true, 'especes'), true, 'pointer une arrivée avec paiement sur place');
select is(public.pointer_arrivee(:'resa', false), true, 'dépointer une arrivée par erreur');
select is(public.pointer_arrivee(:'resa', true), true, 'pointer à nouveau');
select results_eq(
  'select arrive, paye from public.liste_arrivees()',
  $$ values (true, true) $$,
  'la réservation est arrivée et payée'
);
select tests.se_deconnecter();
select results_eq(
  format('select mode_paiement::text, paye_par_nom, paye_le is not null from public.reservations where id = %L', :'resa'),
  $$ values ('especes'::text, 'Bruno'::text, true) $$,
  'le paiement sur place est noté avec qui l''a encaissé, et le dépointage ne l''a pas effacé'
);


-- Supprimer l'événement emporte produits, ventes, menus et réservations.
select lives_ok(format('delete from public.evenements where id = %L', :'ev'), 'un événement avec réservations et ventes se supprime');
select is((select count(*)::int from public.menus_repas where evenement_id = :'ev'), 0, 'ses menus sont supprimés');

select * from finish();
rollback;
