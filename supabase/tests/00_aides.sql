-- Fonctions d'aide communes aux tests pgTAP (chargées en premier, ordre alphabétique).
-- Elles vivent dans le schéma "tests", créé à la volée et jamais présent en production.

create schema if not exists tests;
grant usage on schema tests to anon, authenticated;

-- Crée un utilisateur auth + profil, renvoie son id.
create or replace function tests.creer_membre(p_email text, p_role public.role_membre, p_nom text default 'Test')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email, now(), '{}', '{}', now(), now());
  if p_role is not null then
    -- Membre de test : adresse considérée comme prouvée (connexion par code).
    insert into public.profils (id, nom, role, mail_verifie_le) values (v_id, p_nom, p_role, now());
  end if;
  return v_id;
end;
$$;

-- Se connecter en tant qu'utilisateur (simule le JWT de Supabase).
create or replace function tests.se_connecter(p_id uuid)
returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end;
$$;

create or replace function tests.se_deconnecter()
returns void
language plpgsql
as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', null, true);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated;

begin;
select plan(1);
select has_schema('tests');
select * from finish();
commit;
