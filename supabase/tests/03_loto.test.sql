begin;
select plan(32);

-- Préparation -----------------------------------------------------------
select tests.creer_membre('bureau3@test.fr', 'bureau', 'Alice') as bureau_id \gset
select tests.creer_membre('benevole3@test.fr', 'benevole', 'Bruno') as benevole_id \gset
select tests.creer_membre('benevole4@test.fr', 'benevole', 'Chloé') as benevole2_id \gset

insert into public.evenements (nom) values ('Loto test') returning id as ev \gset
insert into public.evenements (nom) values ('Autre événement') returning id as autre_ev \gset
update public.reglages set evenement_courant_id = :'ev';

select id as cat_h from public.categories where lettre = 'H' \gset

insert into public.recompenses (evenement_id, nom, categorie_id, quantite, jeu)
values (:'ev', 'Cafetière', :'cat_h', 2, 'loto') returning id as cafetiere \gset
insert into public.recompenses (evenement_id, nom, categorie_id, quantite, jeu)
values (:'ev', 'Robot', :'cat_h', 1, 'tombola') returning id as robot \gset
insert into public.recompenses (evenement_id, nom, categorie_id, quantite, jeu)
values (:'ev', 'Enceinte', null, 1, 'loto') returning id as enceinte \gset
insert into public.recompenses (evenement_id, nom, categorie_id, quantite, jeu)
values (:'autre_ev', 'Friteuse', :'cat_h', 1, 'loto') returning id as friteuse \gset

insert into public.parties (evenement_id, numero, nom) values (:'ev', 1, 'Partie 1') returning id as p1 \gset
insert into public.parties (evenement_id, numero, nom) values (:'ev', 2, 'Partie enfants') returning id as p2 \gset
insert into public.parties (evenement_id, numero) values (:'autre_ev', 1) returning id as p_autre \gset
insert into public.lots_partie (partie_id, recompense_id, rang) values (:'p_autre', :'friteuse', 'quine') returning id as lot_autre \gset

-- Affectation des lots ----------------------------------------------------
select lives_ok(
  format('insert into public.lots_partie (partie_id, recompense_id, rang) values (%L, %L, %L)', :'p1', :'cafetiere', 'quine'),
  'affecter un lot loto à une partie'
);
select lives_ok(
  format('insert into public.lots_partie (partie_id, recompense_id, rang) values (%L, %L, %L)', :'p2', :'cafetiere', 'carton_plein'),
  'le second exemplaire peut aller à une autre partie'
);
select throws_like(
  format('insert into public.lots_partie (partie_id, recompense_id, rang) values (%L, %L, %L)', :'p2', :'cafetiere', 'quine'),
  '%déjà affectés%',
  'pas plus d''affectations que d''exemplaires'
);
select throws_like(
  format('insert into public.lots_partie (partie_id, recompense_id, rang) values (%L, %L, %L)', :'p1', :'robot', 'quine'),
  '%n''est pas une récompense du loto%',
  'une récompense tombola ne peut pas être un lot de partie'
);
select throws_like(
  format('insert into public.lots_partie (partie_id, recompense_id, rang) values (%L, %L, %L)', :'p1', :'friteuse', 'quine'),
  '%autre événement%',
  'une récompense d''un autre événement est refusée'
);
select throws_like(
  format('update public.recompenses set quantite = 1 where id = %L', :'cafetiere'),
  '%ne peut pas descendre%',
  'baisser la quantité sous le nombre d''affectations est bloqué'
);
select throws_like(
  format('update public.recompenses set jeu = %L where id = %L', 'tombola', :'cafetiere'),
  '%retirez-la des parties%',
  'passer en tombola une récompense affectée est bloqué'
);
select throws_ok(
  format('insert into public.parties (evenement_id, numero) values (%L, 1)', :'ev'),
  '23505', null,
  'deux parties ne peuvent pas avoir le même numéro'
);

select id as lot1 from public.lots_partie where partie_id = :'p1' \gset

-- Droits ---------------------------------------------------------------
select tests.se_connecter(:'benevole_id');
select throws_ok(
  format('insert into public.lots_partie (partie_id, recompense_id, rang) values (%L, %L, %L)', :'p2', :'enceinte', 'quine'),
  '42501', null,
  'un bénévole ne peut pas affecter de lot'
);
select is((select count(*)::int from public.parties where evenement_id = :'ev'), 2, 'un bénévole lit les parties');

-- Remise d'un lot ------------------------------------------------------
select is(public.remettre_lot(:'lot1', '  Mme Durand ') ->> 'statut', 'ok', 'remettre un lot : ok');
select tests.se_deconnecter();
select is((select gagnant from public.lots_partie where id = :'lot1'), 'Mme Durand', 'le nom du gagnant est enregistré et nettoyé');

select tests.se_connecter(:'benevole2_id');
select is(public.remettre_lot(:'lot1', 'Autre') ->> 'statut', 'deja_remis', 'un lot ne peut pas être remis deux fois');
select is(public.remettre_lot(:'lot1') ->> 'remis_par_nom', 'Bruno', 'la seconde tentative renvoie qui l''a remis');
select lives_ok(format('select public.terminer_partie(%L)', :'p1'), 'un bénévole peut terminer une partie');
select throws_like(format('select public.terminer_partie(%L)', :'p_autre'), '%introuvable%', 'pas de partie d''un autre événement');
select is(public.remettre_lot(:'lot_autre') ->> 'statut', 'inconnu', 'un lot d''un autre événement ne peut pas être remis');
select tests.se_deconnecter();
select is((select terminee from public.parties where id = :'p1'), true, 'la partie est terminée');

select throws_like(
  format('delete from public.lots_partie where id = %L', :'lot1'),
  '%déjà été remis%',
  'un lot remis ne peut pas être retiré'
);
select throws_like(
  format('delete from public.recompenses where id = %L', :'cafetiere'),
  '%déjà été remise au loto%',
  'une récompense remise au loto ne peut pas être supprimée'
);

-- Ventes de cartons ----------------------------------------------------
insert into public.formules_cartons (nom, nb_cartons, prix_cents) values ('1 carton', 1, 500) returning id as f1 \gset
insert into public.formules_cartons (nom, nb_cartons, prix_cents) values ('3 cartons', 3, 1200) returning id as f3 \gset

select tests.se_connecter(:'benevole_id');
select gen_random_uuid() as client1 \gset
select public.enregistrer_vente(
  :'client1', 'cartons', 'especes',
  jsonb_build_array(jsonb_build_object('formule_id', :'f3', 'quantite', 2), jsonb_build_object('formule_id', :'f1', 'quantite', 1, 'prix_cents', 1))
) as vente1 \gset
select is((:'vente1'::jsonb ->> 'total_cents')::int, 2900, 'le total utilise les prix de la base (le prix envoyé est ignoré)');
select is((:'vente1'::jsonb ->> 'deja_enregistree')::boolean, false, 'première vente enregistrée');

-- La même vente rejouée depuis la file hors ligne
select is(
  (public.enregistrer_vente(:'client1', 'cartons', 'especes', jsonb_build_array(jsonb_build_object('formule_id', :'f3', 'quantite', 2))) ->> 'deja_enregistree')::boolean,
  true, 'une vente rejouée est reconnue'
);
select is((select count(*)::int from public.ventes where client_id = :'client1'), 1, 'une vente rejouée n''est pas comptée deux fois');
select is((select sum(nb_cartons)::int from public.lignes_vente l join public.ventes v on v.id = l.vente_id where v.client_id = :'client1'), 7, '7 cartons vendus');

select throws_like(
  $$ select public.enregistrer_vente(gen_random_uuid(), 'cartons', 'cb', '[]'::jsonb) $$,
  '%vide%', 'une vente vide est refusée'
);

-- Annulation : sa dernière vente seulement
select gen_random_uuid() as client2 \gset
select (public.enregistrer_vente(:'client2', 'cartons', 'cb', jsonb_build_array(jsonb_build_object('formule_id', :'f1', 'quantite', 1))) ->> 'id') as vente2 \gset
select throws_like(
  format('select public.annuler_vente(%L)', :'vente1'::jsonb ->> 'id'),
  '%dernière vente%', 'un bénévole ne peut pas annuler une vente qui n''est pas sa dernière'
);
select is(public.annuler_vente(:'vente2'), true, 'un bénévole annule sa dernière vente');
select tests.se_deconnecter();

select tests.se_connecter(:'benevole2_id');
select is_empty('select * from public.ventes', 'un bénévole ne voit pas les ventes des autres');
select tests.se_deconnecter();

select tests.se_connecter(:'bureau_id');
select is(public.annuler_vente((:'vente1'::jsonb ->> 'id')::uuid), true, 'le bureau annule n''importe quelle vente');
select throws_ok(
  $$ insert into public.ventes (evenement_id, client_id, caisse, mode_paiement, total_cents) values (public.evenement_courant(), gen_random_uuid(), 'cartons', 'cb', 0) $$,
  '42501', null, 'même le bureau n''écrit pas une vente sans passer par enregistrer_vente'
);
select tests.se_deconnecter();

-- Suppression d'un événement avec lots remis : la cascade passe
select lives_ok(format('delete from public.evenements where id = %L', :'ev'), 'supprimer un événement avec des lots remis');

select * from finish();
rollback;
