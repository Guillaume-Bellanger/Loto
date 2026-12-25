begin;
select plan(14);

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

update public.invitations set expire_le = now() - interval '1 second' where token_hash = public.hacher_token(:'equipe');
select is_empty(format('select * from public.verifier_invitation(%L)', :'equipe'), 'un lien d''équipe expiré est refusé');

select * from finish();
rollback;
