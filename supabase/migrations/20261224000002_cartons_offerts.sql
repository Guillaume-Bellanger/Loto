-- Retours de recette : stock de cartons, règles des modes HelloAsso et Offert.

-- Stock de cartons ------------------------------------------------------------

alter table public.evenements
  add column cartons_stock integer check (cartons_stock >= 0);

comment on column public.evenements.cartons_stock is
  'Nombre de cartons disponibles au départ (null : pas suivi).';

-- Cartons du stock et cartons sortis (vendus, HelloAsso ou offerts, hors annulations)
-- pour l'événement en cours. Lisible par tous les membres : un bénévole ne voit
-- que ses propres ventes, il ne pourrait pas faire le compte lui-même.
create function public.cartons_restants()
returns table (stock integer, sortis integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  return query
    select e.cartons_stock,
           coalesce((
             select sum(l.nb_cartons)::integer
               from public.ventes v
               join public.lignes_vente l on l.vente_id = v.id
              where v.evenement_id = e.id and v.caisse = 'cartons' and not v.annulee
           ), 0)
      from public.evenements e
     where e.id = public.evenement_courant();
end;
$$;

revoke execute on function public.cartons_restants() from public, anon;
grant execute on function public.cartons_restants() to authenticated;

-- Règles des modes de paiement --------------------------------------------------

-- HelloAsso ne sert qu'aux cartons réservés en ligne.
create function public.ventes_verifier_mode()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.mode_paiement::text = 'helloasso' and new.caisse <> 'cartons' then
    raise exception 'Le paiement HelloAsso ne concerne que la caisse des cartons.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger ventes_verifier_mode
  before insert or update of mode_paiement, caisse on public.ventes
  for each row execute function public.ventes_verifier_mode();

-- Un repas ne s'offre pas par la caisse : les réservations restent en CB, espèces, chèque ou HelloAsso.
create function public.reservations_verifier_mode()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.mode_paiement::text = 'offert' then
    raise exception 'Un repas ne peut pas être noté offert.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger reservations_verifier_mode
  before insert or update of mode_paiement on public.reservations
  for each row execute function public.reservations_verifier_mode();
