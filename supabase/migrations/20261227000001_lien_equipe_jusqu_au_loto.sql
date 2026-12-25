-- Le lien d'équipe reste valable jusqu'au lendemain de l'événement en cours (fin de journée, heure de Paris).
-- Sans date d'événement, ou si elle est passée : 60 jours, comme avant. Au plus un an.
create or replace function public.creer_invitation(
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
  v_date date;
  v_fin timestamptz;
begin
  if not public.est_bureau() then
    raise exception 'Réservé au bureau.' using errcode = '42501';
  end if;
  if p_reutilisable and p_role <> 'benevole' then
    raise exception 'Un lien d''équipe ne sert qu''aux bénévoles : invitez le bureau un par un.' using errcode = 'P0001';
  end if;
  v_token := public._nouvelle_invitation(p_role, p_note, p_jours, auth.uid());
  if p_reutilisable then
    select e.date_evenement into v_date
      from public.reglages r join public.evenements e on e.id = r.evenement_courant_id;
    -- Fin du lendemain de l'événement = début du surlendemain, heure de Paris.
    v_fin := ((v_date + 2)::timestamp at time zone 'Europe/Paris');
    if v_date is null or v_fin <= now() or v_fin > now() + interval '1 year' then
      v_fin := now() + interval '60 days';
    end if;
    update public.invitations
       set reutilisable = true, token_lien = v_token, expire_le = v_fin
     where token_hash = public.hacher_token(v_token);
  end if;
  return v_token;
end;
$$;
