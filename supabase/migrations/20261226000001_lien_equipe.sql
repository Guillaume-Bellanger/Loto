-- Inscription simplifiée : lien d'équipe réutilisable pour les bénévoles.
-- Un seul lien, posté dans le groupe de l'association ou affiché en QR code,
-- permet à chaque bénévole de s'inscrire. Les invitations du bureau restent individuelles.

alter table public.invitations
  add column reutilisable boolean not null default false,
  -- Le lien d'équipe est fait pour être partagé : il est gardé pour être réaffiché au bureau
  -- (lecture réservée au bureau par la RLS). Les liens individuels restent stockés en empreinte seule.
  add column token_lien text,
  add column nb_inscrits integer not null default 0 check (nb_inscrits >= 0),
  add constraint invitations_equipe_benevoles check (not reutilisable or role = 'benevole'),
  add constraint invitations_token_lien check ((token_lien is not null) = reutilisable);

comment on column public.invitations.reutilisable is 'Lien d''équipe : sert plusieurs fois, bénévoles seulement.';
comment on column public.invitations.token_lien is 'Lien d''équipe en clair, pour le réafficher (QR code). Null pour un lien individuel.';

-- Création par le bureau, avec l'option lien d'équipe.
drop function public.creer_invitation(public.role_membre, text, integer);

create function public.creer_invitation(
  p_role public.role_membre default 'benevole',
  p_note text default null,
  p_jours integer default 7,
  p_reutilisable boolean default false
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  if not public.est_bureau() then
    raise exception 'Réservé au bureau.' using errcode = '42501';
  end if;
  if p_reutilisable and p_role <> 'benevole' then
    raise exception 'Un lien d''équipe ne sert qu''aux bénévoles : invitez le bureau un par un.' using errcode = 'P0001';
  end if;
  v_token := public._nouvelle_invitation(p_role, p_note, p_jours, auth.uid());
  if p_reutilisable then
    update public.invitations
       set reutilisable = true, token_lien = v_token
     where token_hash = public.hacher_token(v_token);
  end if;
  return v_token;
end;
$$;

revoke execute on function public.creer_invitation(public.role_membre, text, integer, boolean) from public, anon;
grant execute on function public.creer_invitation(public.role_membre, text, integer, boolean) to authenticated;

-- Un lien d'équipe reste valable après usage, jusqu'à son expiration ou sa suppression.
create or replace function public.verifier_invitation(p_token text)
returns table (role public.role_membre, expire_le timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select i.role, i.expire_le
  from public.invitations i
  where i.token_hash = public.hacher_token(p_token)
    and (i.utilisee_le is null or i.reutilisable)
    and i.expire_le > now()
$$;

create or replace function public.accepter_invitation(p_token text, p_user_id uuid, p_nom text)
returns public.role_membre
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.invitations;
begin
  update public.invitations i
     set utilisee_le = case when i.reutilisable then null else now() end,
         nb_inscrits = i.nb_inscrits + 1
   where i.token_hash = public.hacher_token(p_token)
     and (i.utilisee_le is null or i.reutilisable)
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

  if not v_invitation.reutilisable then
    update public.invitations set utilisee_par = p_user_id where id = v_invitation.id;
  end if;

  return v_invitation.role;
end;
$$;

-- Adresses mail des membres, pour le bureau (repérer une adresse mal tapée).
create function public.emails_membres()
returns table (id uuid, email text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.est_bureau() then
    raise exception 'Réservé au bureau.' using errcode = '42501';
  end if;
  return query select p.id, u.email::text from public.profils p join auth.users u on u.id = p.id;
end;
$$;

revoke execute on function public.emails_membres() from public, anon;
grant execute on function public.emails_membres() to authenticated;

-- Sécurité des comptes ---------------------------------------------------------
-- Une inscription par lien d'équipe connecte sans code : l'adresse n'est pas encore prouvée.
-- mail_verifie_le note la première connexion avec un code reçu par mail.
-- a_ete_bureau marque, pour toujours, un compte qui a eu le rôle bureau.

alter table public.profils
  add column a_ete_bureau boolean not null default false,
  add column mail_verifie_le timestamptz;

comment on column public.profils.a_ete_bureau is 'Le compte a eu le rôle bureau au moins une fois (jamais remis à faux).';
comment on column public.profils.mail_verifie_le is 'Première connexion avec un code reçu par mail (adresse prouvée).';

-- Jusqu'ici, toute connexion passait par un code reçu par mail : les membres actuels ont prouvé leur adresse.
update public.profils set a_ete_bureau = (role = 'bureau'), mail_verifie_le = cree_le;

create function public.profils_marqueurs()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.a_ete_bureau := new.role = 'bureau';
    return new;
  end if;
  new.a_ete_bureau := old.a_ete_bureau or new.role = 'bureau';
  -- Depuis l'application, ce marqueur ne change que par marquer_mail_verifie().
  if current_user in ('authenticated', 'anon') then
    new.mail_verifie_le := old.mail_verifie_le;
  end if;
  if new.role = 'bureau' and old.role <> 'bureau' and new.mail_verifie_le is null then
    raise exception 'Cette personne doit d''abord se connecter une fois avec le code reçu par mail, pour prouver son adresse.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger profils_marqueurs
  before insert or update on public.profils
  for each row execute function public.profils_marqueurs();

-- Retire tout ce qu'une personne connectée sans code a pu ajouter au compte avec la clé publique :
-- sessions (sauf celle gardée), mot de passe (l'application n'en utilise jamais), facteurs MFA,
-- changement d'adresse ou de téléphone en attente, identités liées autres que le mail.
create function public._revoquer_acces(p_user_id uuid, p_session_gardee uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user_id and id is distinct from p_session_gardee;
  delete from auth.mfa_factors where user_id = p_user_id;
  delete from auth.identities where user_id = p_user_id and provider <> 'email';
  update auth.users
     set encrypted_password = null,
         email_change = '', email_change_token_new = '', email_change_token_current = '',
         email_change_confirm_status = 0, email_change_sent_at = null,
         phone_change = ''
   where id = p_user_id;
$$;

revoke execute on function public._revoquer_acces(uuid, uuid) from public, anon, authenticated;

-- Appelée par le serveur (service_role seulement) juste après une connexion avec le code reçu par mail.
-- La première fois, en une seule transaction : l'adresse est notée comme prouvée et toutes les
-- autres sessions du compte sont fermées (celles ouvertes sans code, peut-être par quelqu'un d'autre).
create function public.marquer_mail_verifie(p_user_id uuid, p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profils set mail_verifie_le = now() where id = p_user_id and mail_verifie_le is null;
  if not found then
    return false;
  end if;
  perform public._revoquer_acces(p_user_id, p_session_id);
  return true;
end;
$$;

revoke execute on function public.marquer_mail_verifie(uuid, uuid) from public, anon, authenticated;
grant execute on function public.marquer_mail_verifie(uuid, uuid) to service_role;

-- Ferme toutes les sessions d'un compte (après une correction de son adresse).
create function public.fermer_sessions(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  select public._revoquer_acces(p_user_id, null)
$$;

revoke execute on function public.fermer_sessions(uuid) from public, anon, authenticated;
grant execute on function public.fermer_sessions(uuid) to service_role;

-- Une session fermée (correction d'adresse, première connexion par code) cesse de donner accès
-- tout de suite, sans attendre l'expiration de son jeton (jusqu'à une heure).
create function public.session_ouverte()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    -- L'application ne se connecte que par code mail : une session ouverte par mot de passe est refusée.
    when coalesce(auth.jwt() -> 'amr', '[]'::jsonb) @> '[{"method": "password"}]'::jsonb then false
    when auth.jwt() ->> 'session_id' is null then true -- jetons sans session : tests et service
    else exists (select 1 from auth.sessions s where s.id = (auth.jwt() ->> 'session_id')::uuid)
  end
$$;

revoke execute on function public.session_ouverte() from public, anon;
grant execute on function public.session_ouverte() to authenticated;

create or replace function public.role_courant()
returns public.role_membre
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profils p
  where p.id = auth.uid() and p.actif and public.session_ouverte()
$$;

drop policy "profils : lire le sien ou tout si bureau" on public.profils;
create policy "profils : lire le sien ou tout si bureau"
  on public.profils for select
  to authenticated
  using ((id = (select auth.uid()) and (select public.session_ouverte())) or (select public.est_bureau()));
