-- Socle : profils, rôles, invitations.
-- Toutes les fonctions security definer fixent search_path = '' et qualifient les noms.

create extension if not exists pgcrypto with schema extensions;

-- Rôles ------------------------------------------------------------------

create type public.role_membre as enum ('bureau', 'benevole');

create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 80),
  role public.role_membre not null default 'benevole',
  actif boolean not null default true,
  cree_le timestamptz not null default now()
);

comment on table public.profils is 'Membres de l''association ayant accès à l''application.';

alter table public.profils enable row level security;

-- Fonctions d'aide pour la RLS (security definer pour éviter la récursion sur profils).

create function public.role_courant()
returns public.role_membre
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profils p
  where p.id = auth.uid() and p.actif
$$;

create function public.est_membre()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.role_courant() is not null
$$;

create function public.est_bureau()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.role_courant() = 'bureau', false)
$$;

revoke execute on function public.role_courant() from public, anon;
revoke execute on function public.est_membre() from public, anon;
revoke execute on function public.est_bureau() from public, anon;
grant execute on function public.role_courant() to authenticated;
grant execute on function public.est_membre() to authenticated;
grant execute on function public.est_bureau() to authenticated;

create policy "profils : lire le sien ou tout si bureau"
  on public.profils for select
  to authenticated
  using (id = (select auth.uid()) or (select public.est_bureau()));

create policy "profils : le bureau modifie"
  on public.profils for update
  to authenticated
  using ((select public.est_bureau()))
  with check ((select public.est_bureau()));

-- Pas de policy insert/delete : la création passe par accepter_invitation (service_role).

-- Un membre du bureau ne peut pas se retirer lui-même ses droits (évite de se bloquer).
create function public.proteger_dernier_bureau()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'bureau' and old.actif
     and (new.role <> 'bureau' or not new.actif)
     and not exists (
       select 1 from public.profils p
       where p.id <> old.id and p.role = 'bureau' and p.actif
     ) then
    raise exception 'Il doit rester au moins un membre du bureau actif.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger profils_proteger_dernier_bureau
  before update on public.profils
  for each row execute function public.proteger_dernier_bureau();

-- Invitations ------------------------------------------------------------

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  role public.role_membre not null default 'benevole',
  note text,
  expire_le timestamptz not null default now() + interval '7 days',
  cree_par uuid references public.profils (id) on delete set null,
  cree_le timestamptz not null default now(),
  utilisee_par uuid references public.profils (id) on delete set null,
  utilisee_le timestamptz
);

comment on table public.invitations is 'Liens d''invitation à usage unique. Seule l''empreinte SHA-256 du token est stockée.';

alter table public.invitations enable row level security;

create policy "invitations : le bureau lit"
  on public.invitations for select
  to authenticated
  using ((select public.est_bureau()));

create policy "invitations : le bureau supprime"
  on public.invitations for delete
  to authenticated
  using ((select public.est_bureau()));

create function public.hacher_token(p_token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(p_token, 'sha256'), 'hex')
$$;

-- Génère un token aléatoire (base64url, 32 octets) et enregistre son empreinte.
create function public._nouvelle_invitation(
  p_role public.role_membre,
  p_note text,
  p_jours integer,
  p_cree_par uuid
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if p_jours is null or p_jours < 1 or p_jours > 60 then
    raise exception 'La durée de validité doit être comprise entre 1 et 60 jours.'
      using errcode = 'P0001';
  end if;
  v_token := translate(encode(extensions.gen_random_bytes(32), 'base64'), '+/=', '-_');
  insert into public.invitations (token_hash, role, note, expire_le, cree_par)
  values (public.hacher_token(v_token), p_role, nullif(trim(p_note), ''), now() + make_interval(days => p_jours), p_cree_par);
  return v_token;
end;
$$;

revoke execute on function public._nouvelle_invitation(public.role_membre, text, integer, uuid) from public, anon, authenticated;

-- Création d'une invitation par le bureau.
create function public.creer_invitation(
  p_role public.role_membre default 'benevole',
  p_note text default null,
  p_jours integer default 7
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.est_bureau() then
    raise exception 'Réservé au bureau.' using errcode = '42501';
  end if;
  return public._nouvelle_invitation(p_role, p_note, p_jours, auth.uid());
end;
$$;

revoke execute on function public.creer_invitation(public.role_membre, text, integer) from public, anon;
grant execute on function public.creer_invitation(public.role_membre, text, integer) to authenticated;

-- Première invitation (bureau), à lancer une seule fois depuis l'éditeur SQL de Supabase.
-- Refuse s'il existe déjà un membre du bureau.
create function public.creer_invitation_initiale()
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profils where role = 'bureau' and actif) then
    raise exception 'Un membre du bureau existe déjà : créez les invitations depuis l''application.'
      using errcode = 'P0001';
  end if;
  return public._nouvelle_invitation('bureau', 'Invitation initiale', 7, null);
end;
$$;

revoke execute on function public.creer_invitation_initiale() from public, anon, authenticated;

-- Vérifie un token sans le consommer (appelée côté serveur avec la clé service_role).
create function public.verifier_invitation(p_token text)
returns table (role public.role_membre, expire_le timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.role, i.expire_le
  from public.invitations i
  where i.token_hash = public.hacher_token(p_token)
    and i.utilisee_le is null
    and i.expire_le > now()
$$;

revoke execute on function public.verifier_invitation(text) from public, anon, authenticated;
grant execute on function public.verifier_invitation(text) to service_role;

-- Consomme l'invitation et crée le profil, de façon atomique.
-- Appelée côté serveur (service_role) après création du compte auth.
create function public.accepter_invitation(p_token text, p_user_id uuid, p_nom text)
returns public.role_membre
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.invitations;
begin
  update public.invitations i
     set utilisee_le = now()
   where i.token_hash = public.hacher_token(p_token)
     and i.utilisee_le is null
     and i.expire_le > now()
  returning * into v_invitation;

  if not found then
    raise exception 'Invitation invalide, expirée ou déjà utilisée.' using errcode = 'P0002';
  end if;

  if exists (select 1 from public.profils where id = p_user_id) then
    raise exception 'Ce compte a déjà accès à l''application. Connectez-vous directement.'
      using errcode = 'P0001';
  end if;

  insert into public.profils (id, nom, role)
  values (p_user_id, trim(p_nom), v_invitation.role);

  update public.invitations set utilisee_par = p_user_id where id = v_invitation.id;

  return v_invitation.role;
end;
$$;

revoke execute on function public.accepter_invitation(text, uuid, text) from public, anon, authenticated;
grant execute on function public.accepter_invitation(text, uuid, text) to service_role;

-- Keepalive --------------------------------------------------------------
-- Interrogée tous les 3 jours par GitHub Actions pour éviter la mise en pause du projet gratuit.

create function public.ping()
returns text
language sql
stable
set search_path = ''
as $$
  select 'ok'::text
$$;

grant execute on function public.ping() to anon, authenticated;

-- Retrouve un compte auth par mail (pour une invitation adressée à quelqu'un qui a déjà un compte).
create function public.id_utilisateur_par_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.id from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1
$$;

revoke execute on function public.id_utilisateur_par_email(text) from public, anon, authenticated;
grant execute on function public.id_utilisateur_par_email(text) to service_role;
