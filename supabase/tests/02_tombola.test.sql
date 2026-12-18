begin;
select plan(39);

-- Préparation -----------------------------------------------------------
select tests.creer_membre('bureau@test.fr', 'bureau', 'Alice') as bureau_id \gset
select tests.creer_membre('benevole@test.fr', 'benevole', 'Bruno') as benevole_id \gset
select tests.creer_membre('benevole2@test.fr', 'benevole', 'Chloé') as benevole2_id \gset

insert into public.evenements (nom, prix_enveloppe_cents) values ('Fête test', 200) returning id as ev \gset
update public.reglages set evenement_courant_id = :'ev';

select id as cat_b from public.categories where lettre = 'B' \gset
select id as cat_c from public.categories where lettre = 'C' \gset
select id as cat_j from public.categories where lettre = 'J' \gset

-- Données de référence ---------------------------------------------------
select is((select count(*)::int from public.categories), 10, '10 catégories par défaut');
select is((select count(*)::int from public.mots_cles), 52, '52 mots-clés par défaut');
select is((select lettre from public.categories where super_lot), 'J', 'J est la catégorie Super lot');

-- Création : une enveloppe par exemplaire --------------------------------
insert into public.recompenses (evenement_id, nom, categorie_id, quantite)
values (:'ev', 'Bouteille de vin', :'cat_b', 3) returning id as vin \gset

select is((select count(*)::int from public.enveloppes where recompense_id = :'vin'), 3, '3 exemplaires : 3 enveloppes');
select results_eq(
  format('select numero from public.enveloppes where recompense_id = %L order by numero', :'vin'),
  array[1, 2, 3],
  'numéros 1, 2, 3 dans la catégorie B'
);
select is(
  (select count(*)::int from public.enveloppes where recompense_id = :'vin' and code ~ '^B[0-9]+-[ABCDEFGHJKMNPQRSTUVWXYZ]{3}$'),
  3, 'format du code : B<numéro>-<3 lettres sans O, I, L>'
);

insert into public.recompenses (evenement_id, nom, categorie_id, quantite)
values (:'ev', 'Chocolats', :'cat_b', 2) returning id as choco \gset
select results_eq(
  format('select numero from public.enveloppes where recompense_id = %L order by numero', :'choco'),
  array[4, 5],
  'la séquence continue dans la catégorie (4, 5)'
);

insert into public.recompenses (evenement_id, nom, categorie_id, quantite)
values (:'ev', 'Bougie', :'cat_c', 1) returning id as bougie \gset
select is((select code ~ '^C1-' from public.enveloppes where recompense_id = :'bougie'), true, 'chaque catégorie a sa propre séquence (C1)');

-- Stabilité des codes ----------------------------------------------------
create temp table codes_avant as select id, code from public.enveloppes where evenement_id = :'ev';

update public.recompenses set nom = 'Grand cru' where id = :'vin';
select is(
  (select count(*)::int from public.enveloppes e join codes_avant a using (id) where e.code = a.code),
  6, 'renommer une récompense ne change aucun code'
);

delete from public.recompenses where id = :'vin';
select is(
  (select count(*)::int from public.enveloppes e join codes_avant a using (id) where e.code = a.code),
  3, 'supprimer une récompense ne change pas les codes des autres'
);

insert into public.recompenses (evenement_id, nom, categorie_id, quantite)
values (:'ev', 'Champagne', :'cat_b', 1) returning id as champ \gset
select is((select numero from public.enveloppes where recompense_id = :'champ'), 6, 'un numéro supprimé n''est jamais réutilisé');

select is(
  (select count(*)::int from (select code from public.enveloppes group by evenement_id, code having count(*) > 1) d),
  0, 'aucun code en double'
);

-- Quantités ------------------------------------------------------------
update public.recompenses set quantite = 5 where id = :'choco';
select is((select count(*)::int from public.enveloppes where recompense_id = :'choco'), 5, 'augmenter la quantité crée les enveloppes manquantes');
select results_eq(
  format('select numero from public.enveloppes where recompense_id = %L order by numero', :'choco'),
  array[4, 5, 7, 8, 9],
  'les anciennes enveloppes gardent leur numéro, les nouvelles suivent le compteur'
);

-- Imprimer 3 enveloppes sur 5
select tests.se_connecter(:'benevole_id');
select is(
  public.marquer_imprimees(array(select id from public.enveloppes where recompense_id = :'choco' order by numero limit 3)),
  3, 'marquer_imprimees renvoie le nombre d''enveloppes marquées'
);
select tests.se_deconnecter();

update public.recompenses set quantite = 3 where id = :'choco';
select is((select count(*)::int from public.enveloppes where recompense_id = :'choco'), 3, 'diminuer supprime les enveloppes libres');
select is(
  (select count(*)::int from public.enveloppes where recompense_id = :'choco' and statut = 'imprimee'),
  3, 'les enveloppes imprimées sont conservées'
);

select throws_like(
  format('update public.recompenses set quantite = 2 where id = %L', :'choco'),
  '%déjà imprimée%',
  'diminuer sous le nombre d''enveloppes imprimées est bloqué avec un message clair'
);

select throws_like(
  format('delete from public.recompenses where id = %L', :'choco'),
  '%Suppression impossible%',
  'supprimer une récompense dont des enveloppes sont imprimées est bloqué'
);

-- Changement de catégorie : enveloppes libres recréées, imprimées conservées
insert into public.recompenses (evenement_id, nom, categorie_id, quantite)
values (:'ev', 'Coffret', :'cat_b', 2) returning id as coffret \gset
select tests.se_connecter(:'bureau_id');
select public.marquer_imprimees(array(select id from public.enveloppes where recompense_id = :'coffret' order by numero limit 1));
select tests.se_deconnecter();
update public.recompenses set categorie_id = :'cat_j' where id = :'coffret';
select results_eq(
  format('select lettre from public.enveloppes where recompense_id = %L order by lettre', :'coffret'),
  array['B', 'J'],
  'changement de catégorie : l''enveloppe imprimée garde son code B, la libre devient J'
);

-- À classer et loto : pas d'enveloppe
insert into public.recompenses (evenement_id, nom, categorie_id, quantite)
values (:'ev', 'Objet mystère', null, 2) returning id as mystere \gset
select is((select count(*)::int from public.enveloppes where recompense_id = :'mystere'), 0, '« À classer » : aucune enveloppe');
update public.recompenses set categorie_id = :'cat_c' where id = :'mystere';
select is((select count(*)::int from public.enveloppes where recompense_id = :'mystere'), 2, 'une fois classée, les enveloppes sont créées');

insert into public.recompenses (evenement_id, nom, categorie_id, quantite, jeu)
values (:'ev', 'Lot loto', :'cat_b', 2, 'loto') returning id as loto \gset
select is((select count(*)::int from public.enveloppes where recompense_id = :'loto'), 0, 'loto : aucune enveloppe');

-- Remise ---------------------------------------------------------------
select code as code_choco from public.enveloppes where recompense_id = :'choco' order by numero limit 1 \gset

select tests.se_connecter(:'benevole_id');
select is(public.claim_envelope(:'code_choco') ->> 'statut', 'ok', 'premier appel à claim_envelope : ok');
select tests.se_deconnecter();

select tests.se_connecter(:'benevole2_id');
select is(public.claim_envelope(:'code_choco') ->> 'statut', 'deja_remise', 'second appel : déjà remise');
select is(public.claim_envelope(:'code_choco') ->> 'remise_par_nom', 'Bruno', 'second appel : renvoie le bénévole de la première remise');
select isnt(public.claim_envelope(:'code_choco') ->> 'remise_le', null, 'second appel : renvoie l''heure de la première remise');
select is(
  public.claim_envelope(lower(replace(:'code_choco', '-', ' '))) ->> 'statut', 'deja_remise',
  'la saisie est normalisée (minuscules, espaces, tiret absent)'
);
select is(public.claim_envelope('Z99-AAA') ->> 'statut', 'inconnu', 'code inconnu');
select tests.se_deconnecter();

select is(
  (select remise_par from public.enveloppes where code = :'code_choco'), :'benevole_id'::uuid,
  'la remise enregistre le bénévole'
);

-- Annulation de remise : bureau seulement
select tests.se_connecter(:'benevole_id');
select throws_ok(format('select public.annuler_remise(%L)', :'code_choco'), '42501', null, 'un bénévole ne peut pas annuler une remise');
select tests.se_deconnecter();
select tests.se_connecter(:'bureau_id');
select is(public.annuler_remise(:'code_choco'), true, 'le bureau annule une remise');
select tests.se_deconnecter();
select is((select statut::text from public.enveloppes where code = :'code_choco'), 'imprimee', 'après annulation : retour au statut imprimée');

-- RLS ------------------------------------------------------------------
insert into public.donateurs (nom, telephone) values ('Cave Dupont', '0600000000') returning id as donateur \gset
select count(*) as nb_donateurs from public.donateurs \gset

select tests.se_connecter(:'benevole_id');
select is_empty('select * from public.donateurs', 'un bénévole ne lit pas les donateurs');
select throws_ok(
  $$ insert into public.enveloppes (evenement_id, recompense_id, lettre, numero, suffixe)
     select evenement_id, recompense_id, 'Z', 1, 'AAA' from public.enveloppes limit 1 $$,
  '42501', null,
  'un bénévole ne peut pas créer d''enveloppe à la main'
);
update public.enveloppes set statut = 'remise' where code = :'code_choco';
-- Un bénévole ne peut pas rattacher un donateur.
insert into public.recompenses (evenement_id, nom, categorie_id, donateur_id, cree_par)
values (:'ev', 'Plaid', :'cat_c', :'donateur', :'bureau_id') returning id as plaid \gset
select tests.se_deconnecter();
select is((select cree_par from public.recompenses where id = :'plaid'), :'benevole_id'::uuid, 'l''auteur est toujours la personne connectée');

select is((select statut::text from public.enveloppes where code = :'code_choco'), 'imprimee', 'un bénévole ne peut pas modifier une enveloppe directement');
select is((select donateur_id from public.recompenses where id = :'plaid'), null, 'un donateur choisi par un bénévole est ignoré');

select tests.se_connecter(:'bureau_id');
select is((select count(*)::int from public.donateurs), :nb_donateurs, 'le bureau lit tous les donateurs');
select tests.se_deconnecter();

select * from finish();
rollback;
