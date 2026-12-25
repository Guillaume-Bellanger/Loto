begin;
select plan(32);

select tests.creer_membre('bureau8@test.fr', 'bureau', 'Alice') as bureau_id \gset
select tests.creer_membre('benevole8@test.fr', 'benevole', 'Bruno') as benevole_id \gset
select gen_random_uuid() as u1 \gset
select gen_random_uuid() as u2 \gset
select gen_random_uuid() as u3 \gset
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at)
select v.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', v.email, now(), now()
from (values (:'u1'::uuid, 'u1@test.fr'), (:'u2'::uuid, 'u2@test.fr'), (:'u3'::uuid, 'u3@test.fr')) as v (id, email);

-- Création -------------------------------------------------------------------
select tests.se_connecter(:'bureau_id');
select public.creer_invitation('benevole', 'Groupe WhatsApp', 30, true) as equipe \gset
select throws_like(
  $$ select public.creer_invitation('bureau', null, 7, true) $$,
  '%bénévoles%', 'un lien d''équipe ne sert pas à inviter le bureau'
);
select results_eq(
  format('select reutilisable, token_lien = %L, nb_inscrits from public.invitations where token_hash = public.hacher_token(%L)', :'equipe', :'equipe'),
  $$ values (true, true, 0) $$,
  'le lien d''équipe est réaffichable par le bureau'
);
select is(
  (select expire_le::date from public.invitations where token_hash = public.hacher_token(:'equipe')), (now() + interval '60 days')::date,
  'sans événement daté, le lien d''équipe dure 60 jours'
);
reset role;
insert into public.evenements (id, nom, date_evenement) values ('00000000-0000-0000-0000-0000000000e8', 'Loto test', current_date + 100);
update public.reglages set evenement_courant_id = '00000000-0000-0000-0000-0000000000e8';
select tests.se_connecter(:'bureau_id');
select public.creer_invitation('benevole', null, 7, true) as equipe_loto \gset
select is(
  (select expire_le from public.invitations where token_hash = public.hacher_token(:'equipe_loto')),
  ((current_date + 102)::timestamp at time zone 'Europe/Paris'),
  'le lien d''équipe dure jusqu''à la fin du lendemain du loto'
);
select public.creer_invitation('benevole', null, 7) as perso_loto \gset
select is(
  (select expire_le::date from public.invitations where token_hash = public.hacher_token(:'perso_loto')), (now() + interval '7 days')::date,
  'un lien individuel garde sa durée de 7 jours'
);
select public.creer_invitation('benevole', 'Martine', 7) as perso \gset
select is(
  (select token_lien from public.invitations where token_hash = public.hacher_token(:'perso')), null,
  'un lien individuel n''est gardé qu''en empreinte'
);
select is((select count(*)::int from public.emails_membres() where email in ('bureau8@test.fr', 'benevole8@test.fr')), 2, 'le bureau lit les mails des membres');
select tests.se_deconnecter();

select tests.se_connecter(:'benevole_id');
select throws_ok($$ select public.creer_invitation('benevole', null, 7, true) $$, '42501', null, 'un bénévole ne crée pas de lien d''équipe');
select is_empty($$ select token_lien from public.invitations $$, 'un bénévole ne voit pas le lien d''équipe');
select throws_ok($$ select * from public.emails_membres() $$, '42501', null, 'un bénévole ne lit pas les mails');
select tests.se_deconnecter();

-- Utilisation (service_role) ---------------------------------------------------
select is(public.accepter_invitation(:'equipe', :'u1', 'Un')::text, 'benevole', 'premier bénévole inscrit par le lien d''équipe');
select is(public.accepter_invitation(:'equipe', :'u2', 'Deux')::text, 'benevole', 'le lien d''équipe sert encore');
select is((select nb_inscrits from public.invitations where token_hash = public.hacher_token(:'equipe')), 2, 'les inscriptions sont comptées');
select isnt_empty(format('select * from public.verifier_invitation(%L)', :'equipe'), 'le lien d''équipe reste valable');
select throws_like(
  format('select public.accepter_invitation(%L, %L, %L)', :'equipe', :'benevole_id', 'Bis'),
  '%déjà accès%', 'un membre existant ne repasse pas par le lien d''équipe'
);

select public.accepter_invitation(:'perso', :'u3', 'Martine');
select is_empty(format('select * from public.verifier_invitation(%L)', :'perso'), 'un lien individuel ne sert toujours qu''une fois');

-- Adresse prouvée et passage au bureau ------------------------------------------
select is((select mail_verifie_le from public.profils where id = :'u1'), null, 'un inscrit par lien n''a pas encore prouvé son adresse');
select tests.se_connecter(:'bureau_id');
select throws_like(
  format('update public.profils set role = %L where id = %L', 'bureau', :'u1'),
  '%code reçu par mail%', 'on ne passe pas au bureau un compte dont l''adresse n''est pas prouvée'
);
update public.profils set mail_verifie_le = now() where id = :'u1';
select tests.se_deconnecter();
select is((select mail_verifie_le from public.profils where id = :'u1'), null, 'le bureau ne marque pas lui-même une adresse comme prouvée');

select tests.se_connecter(:'u1');
select throws_ok(format('select public.marquer_mail_verifie(%L, null)', :'u1'), '42501', null, 'un membre ne se déclare pas lui-même « adresse prouvée »');
select throws_ok(format('select public.fermer_sessions(%L)', :'u1'), '42501', null, 'un membre ne ferme pas les sessions d''un compte');
select tests.se_deconnecter();
update auth.users set encrypted_password = 'mot-de-passe-du-pirate', email_change = 'pirate@test.fr' where id = :'u1';
select gen_random_uuid() as s_pirate \gset
select gen_random_uuid() as s_vrai \gset
insert into auth.sessions (id, user_id, created_at, updated_at) values (:'s_pirate', :'u1', now(), now()), (:'s_vrai', :'u1', now(), now());
select is(public.marquer_mail_verifie(:'u1', :'s_vrai'), true, 'la première connexion par code prouve l''adresse');
select results_eq(format('select id from auth.sessions where user_id = %L', :'u1'), format('values (%L::uuid)', :'s_vrai'), 'et ferme les autres sessions du compte');
select results_eq(
  format('select encrypted_password is null, email_change from auth.users where id = %L', :'u1'),
  $$ values (true, ''::varchar) $$,
  'et efface le mot de passe et le changement d''adresse ajoutés sans code'
);
select is(public.marquer_mail_verifie(:'u1', :'s_vrai'), false, 'les connexions suivantes ne changent rien');
select set_config('request.jwt.claims', json_build_object('sub', :'u1', 'role', 'authenticated', 'session_id', :'s_vrai', 'amr', json_build_array(json_build_object('method', 'password')))::text, true);
set local role authenticated;
select is(public.est_membre(), false, 'une session ouverte par mot de passe ne donne pas accès');
select tests.se_deconnecter();

select tests.se_connecter(:'bureau_id');
update public.profils set role = 'bureau' where id = :'u1';
update public.profils set role = 'benevole', a_ete_bureau = false where id = :'u1';
select tests.se_deconnecter();
select results_eq(
  format('select role::text, a_ete_bureau from public.profils where id = %L', :'u1'),
  $$ values ('benevole', true) $$,
  'un compte passé par le bureau en garde la marque, même redevenu bénévole'
);
select is((select a_ete_bureau from public.profils where id = :'u2'), false, 'un bénévole n''a pas la marque du bureau');

-- Session fermée ----------------------------------------------------------------
select gen_random_uuid() as sess \gset
insert into auth.sessions (id, user_id, created_at, updated_at) values (:'sess', :'u2', now(), now());
select set_config('request.jwt.claims', json_build_object('sub', :'u2', 'role', 'authenticated', 'session_id', :'sess')::text, true);
set local role authenticated;
select is(public.est_membre(), true, 'une session ouverte donne accès');
reset role;
select public.fermer_sessions(:'u2');
set local role authenticated;
select is(public.est_membre(), false, 'une session fermée ne donne plus accès, même avec un jeton encore valable');
select is_empty('select * from public.profils', 'une session fermée ne lit plus son profil');
select tests.se_deconnecter();

update public.invitations set expire_le = now() - interval '1 second' where token_hash = public.hacher_token(:'equipe');
select is_empty(format('select * from public.verifier_invitation(%L)', :'equipe'), 'un lien d''équipe expiré est refusé');

select * from finish();
rollback;
