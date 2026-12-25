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
