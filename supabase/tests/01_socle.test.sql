begin;
select plan(17);

-- Préparation -----------------------------------------------------------
select tests.creer_membre('bureau@test.fr', 'bureau', 'Bureau') as bureau_id \gset
select tests.creer_membre('benevole@test.fr', 'benevole', 'Bénévole') as benevole_id \gset
select tests.creer_membre('nouveau@test.fr', null) as nouveau_id \gset

-- Indépendant des données déjà présentes : seul le bureau de test reste actif (annulé par le rollback).
update public.profils set actif = false where role = 'bureau' and id <> :'bureau_id';
select count(*) as nb_profils from public.profils \gset

-- Invitation initiale refusée quand un bureau existe déjà
select throws_ok(
  $$ select public.creer_invitation_initiale() $$,
  'P0001', null,
  'creer_invitation_initiale refuse s''il existe déjà un bureau'
);

-- RLS profils : le bénévole ne voit que son profil --------------------
select tests.se_connecter(:'benevole_id');
select is((select count(*) from public.profils)::int, 1, 'un bénévole ne voit que son propre profil');
select is(public.est_bureau(), false, 'est_bureau() faux pour un bénévole');
select is(public.est_membre(), true, 'est_membre() vrai pour un bénévole actif');

select throws_ok(
  $$ select public.creer_invitation('benevole') $$,
  '42501', null,
  'un bénévole ne peut pas créer d''invitation'
);

select is_empty($$ select * from public.invitations $$, 'un bénévole ne voit aucune invitation');

-- Un bénévole ne peut pas se promouvoir
update public.profils set role = 'bureau' where id = :'benevole_id';
select tests.se_deconnecter();
select is((select role::text from public.profils where id = :'benevole_id'), 'benevole', 'un bénévole ne peut pas changer son rôle');

-- Un bénévole ne peut pas appeler les fonctions réservées au serveur
select tests.se_connecter(:'benevole_id');
select throws_ok(
  $$ select public.accepter_invitation('x', gen_random_uuid(), 'Pirate') $$,
  '42501', null,
  'accepter_invitation est interdite au rôle authenticated'
);
select tests.se_deconnecter();

-- Bureau : création d'invitation ---------------------------------------
select tests.se_connecter(:'bureau_id');
select is((select count(*) from public.profils)::int, :nb_profils, 'le bureau voit tous les profils');
select public.creer_invitation('benevole', 'Pour Martine', 7) as token \gset
select tests.se_deconnecter();

select is(length(:'token'), 43, 'le token fait 43 caractères (32 octets en base64url sans =)');
select is(
  (select count(*) from public.invitations where token_hash = :'token')::int, 0,
  'le token n''est jamais stocké en clair'
);
select is(
  (select role::text from public.verifier_invitation(:'token')), 'benevole',
  'verifier_invitation retrouve le rôle'
);

-- Acceptation ---------------------------------------------------------
select is(
  public.accepter_invitation(:'token', :'nouveau_id', '  Martine  ')::text, 'benevole',
  'accepter_invitation crée le profil avec le rôle de l''invitation'
);
select is((select nom from public.profils where id = :'nouveau_id'), 'Martine', 'le nom est nettoyé');

select throws_ok(
  format('select public.accepter_invitation(%L, gen_random_uuid(), %L)', :'token', 'Autre'),
  'P0002', null,
  'une invitation ne sert qu''une fois'
);

-- Invitation expirée
update public.invitations set expire_le = now() - interval '1 second', utilisee_le = null, utilisee_par = null
 where token_hash = public.hacher_token(:'token');
select is_empty(format('select * from public.verifier_invitation(%L)', :'token'), 'une invitation expirée est refusée');

-- Dernier bureau protégé
select throws_ok(
  format('update public.profils set role = %L where id = %L', 'benevole', :'bureau_id'),
  'P0001', null,
  'on ne peut pas retirer le dernier membre du bureau'
);

select * from finish();
rollback;
