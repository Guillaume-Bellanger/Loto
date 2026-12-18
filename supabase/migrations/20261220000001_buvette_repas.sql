-- Module 3 : buvette (produits, stock, caisse) et repas (menus, réservations, arrivées).

-- Produits de la buvette ---------------------------------------------------------

create type public.categorie_produit as enum ('boissons', 'sale', 'sucre', 'repas');

create table public.produits (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 60),
  categorie public.categorie_produit not null default 'boissons',
  prix_cents integer not null check (prix_cents >= 0),
  actif boolean not null default true,
  ordre integer not null default 0,
  -- Stock suivi seulement si renseigné. Il peut passer sous zéro : on ne bloque jamais une vente.
  stock integer,
  seuil_alerte integer check (seuil_alerte >= 0),
  -- Quantité visée après les courses : la liste de courses propose d'en racheter jusqu'à ce niveau.
  stock_prevu integer check (stock_prevu >= 0),
  cree_le timestamptz not null default now()
);

create index produits_evenement on public.produits (evenement_id, categorie, ordre);

-- Composition simple : un « Menu » décompte ses composants au lieu de lui-même.
create table public.produit_composants (
  produit_id uuid not null references public.produits (id) on delete cascade,
  composant_id uuid not null references public.produits (id) on delete cascade,
  quantite integer not null default 1 check (quantite between 1 and 20),
  primary key (produit_id, composant_id),
  check (produit_id <> composant_id)
);

create function public.produit_composants_verifier()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select evenement_id from public.produits where id = new.produit_id)
     is distinct from (select evenement_id from public.produits where id = new.composant_id) then
    raise exception 'Le composant doit appartenir au même événement.' using errcode = 'P0001';
  end if;
  -- Un seul niveau : un composant n'a pas lui-même de composition, et un produit composé n'est pas un composant.
  if exists (select 1 from public.produit_composants where produit_id = new.composant_id)
     or exists (select 1 from public.produit_composants where composant_id = new.produit_id) then
    raise exception 'Une composition ne peut pas contenir un produit composé.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger produit_composants_verifier
  before insert or update on public.produit_composants
  for each row execute function public.produit_composants_verifier();

create type public.motif_stock as enum ('vente', 'annulation', 'entree', 'correction');

create table public.mouvements_stock (
  id uuid primary key default gen_random_uuid(),
  produit_id uuid not null references public.produits (id) on delete cascade,
  delta integer not null,
  motif public.motif_stock not null,
  vente_id uuid references public.ventes (id) on delete set null,
  cree_par uuid references public.profils (id) on delete set null,
  cree_par_nom text,
  cree_le timestamptz not null default clock_timestamp()
);

create index mouvements_stock_produit on public.mouvements_stock (produit_id, cree_le desc);

alter table public.produits enable row level security;
alter table public.produit_composants enable row level security;
alter table public.mouvements_stock enable row level security;

create policy "produits : les membres lisent" on public.produits
  for select to authenticated using ((select public.est_membre()));
create policy "produits : le bureau écrit" on public.produits
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));
create policy "produit_composants : les membres lisent" on public.produit_composants
  for select to authenticated using ((select public.est_membre()));
create policy "produit_composants : le bureau écrit" on public.produit_composants
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));
-- Le journal du stock s'écrit seulement par les fonctions ci-dessous.
create policy "mouvements_stock : les membres lisent" on public.mouvements_stock
  for select to authenticated using ((select public.est_membre()));

alter table public.lignes_vente add column produit_id uuid references public.produits (id) on delete set null;

-- Applique un mouvement de stock pour une ligne vendue ou annulée (p_sens = -1 ou +1).
create function public._stock_ligne(p_produit uuid, p_quantite integer, p_sens integer, p_vente uuid, p_motif public.motif_stock)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c record;
  v_nom text;
begin
  select nom into v_nom from public.profils where id = auth.uid();
  if exists (select 1 from public.produit_composants where produit_id = p_produit) then
    for c in select composant_id, quantite from public.produit_composants where produit_id = p_produit loop
      update public.produits set stock = stock + p_sens * p_quantite * c.quantite
       where id = c.composant_id and stock is not null;
      if found then
        insert into public.mouvements_stock (produit_id, delta, motif, vente_id, cree_par, cree_par_nom)
        values (c.composant_id, p_sens * p_quantite * c.quantite, p_motif, p_vente, auth.uid(), v_nom);
      end if;
    end loop;
  else
    update public.produits set stock = stock + p_sens * p_quantite where id = p_produit and stock is not null;
    if found then
      insert into public.mouvements_stock (produit_id, delta, motif, vente_id, cree_par, cree_par_nom)
      values (p_produit, p_sens * p_quantite, p_motif, p_vente, auth.uid(), v_nom);
    end if;
  end if;
end;
$$;

revoke execute on function public._stock_ligne(uuid, integer, integer, uuid, public.motif_stock) from public, anon, authenticated;

-- Entrée de stock (courses faites) ou correction après comptage. Ouvert aux membres, tracé dans le journal.
create function public.mouvement_stock(p_produit_id uuid, p_quantite integer, p_motif public.motif_stock)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.produits;
  v_delta integer;
  v_nom text;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if p_motif not in ('entree', 'correction') then
    raise exception 'Mouvement non autorisé.' using errcode = 'P0001';
  end if;
  select * into p from public.produits where id = p_produit_id and evenement_id = public.evenement_courant() for update;
  if not found then
    raise exception 'Produit introuvable dans l''événement en cours.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.produit_composants where produit_id = p.id) then
    raise exception 'Le stock d''un produit composé se gère sur ses composants.' using errcode = 'P0001';
  end if;
  if p_quantite is null or p_quantite < 0 or p_quantite > 100000 or (p_motif = 'entree' and p_quantite = 0) then
    raise exception 'Quantité invalide.' using errcode = 'P0001';
  end if;
  -- Entrée : on ajoute. Correction : p_quantite est le stock compté.
  v_delta := case when p_motif = 'entree' then p_quantite else p_quantite - coalesce(p.stock, 0) end;
  update public.produits set stock = coalesce(stock, 0) + v_delta where id = p.id returning stock into p.stock;
  select nom into v_nom from public.profils where id = auth.uid();
  insert into public.mouvements_stock (produit_id, delta, motif, cree_par, cree_par_nom)
  values (p.id, v_delta, p_motif, auth.uid(), v_nom);
  return p.stock;
end;
$$;

revoke execute on function public.mouvement_stock(uuid, integer, public.motif_stock) from public, anon;
grant execute on function public.mouvement_stock(uuid, integer, public.motif_stock) to authenticated;

-- Vente : ajoute la caisse buvette (prix lus en base, stock décompté). Même contrat qu'au module 2.
create or replace function public.enregistrer_vente(
  p_client_id uuid,
  p_caisse public.caisse,
  p_mode public.mode_paiement,
  p_lignes jsonb,
  p_vendu_le timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_evenement uuid := public.evenement_courant();
  v_vente public.ventes;
  v_nom text;
  v_ligne jsonb;
  v_formule public.formules_cartons;
  v_produit public.produits;
  v_quantite integer;
  v_total integer := 0;
  v_vendu_le timestamptz;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;

  select * into v_vente from public.ventes where client_id = p_client_id;
  if found then
    return jsonb_build_object('id', v_vente.id, 'deja_enregistree', true, 'total_cents', v_vente.total_cents);
  end if;

  if v_evenement is null then
    raise exception 'Aucun événement en cours.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_lignes) <> 'array' or jsonb_array_length(p_lignes) = 0 then
    raise exception 'La vente est vide.' using errcode = 'P0001';
  end if;

  -- Heure de la vente sur le téléphone, si elle est plausible.
  v_vendu_le := case
    when p_vendu_le is null or p_vendu_le > now() + interval '5 minutes' or p_vendu_le < now() - interval '3 days' then now()
    else p_vendu_le
  end;

  select nom into v_nom from public.profils where id = auth.uid();

  insert into public.ventes (evenement_id, client_id, caisse, mode_paiement, total_cents, vendu_le, cree_par, cree_par_nom)
  values (v_evenement, p_client_id, p_caisse, p_mode, 0, v_vendu_le, auth.uid(), v_nom)
  on conflict (client_id) do nothing
  returning * into v_vente;

  if not found then
    -- Même vente envoyée deux fois au même instant : l'autre envoi l'a enregistrée.
    select * into v_vente from public.ventes where client_id = p_client_id;
    return jsonb_build_object('id', v_vente.id, 'deja_enregistree', true, 'total_cents', v_vente.total_cents);
  end if;

  for v_ligne in select * from jsonb_array_elements(p_lignes) loop
    v_quantite := (v_ligne ->> 'quantite')::integer;
    if v_quantite is null or v_quantite < 1 or v_quantite > 100 then
      raise exception 'Quantité invalide.' using errcode = 'P0001';
    end if;
    -- Un article désactivé reste accepté : la vente a pu être faite hors ligne avant la désactivation.
    -- Le prix vient toujours de la base, jamais du téléphone.
    if p_caisse = 'cartons' then
      select * into v_formule from public.formules_cartons where id = (v_ligne ->> 'formule_id')::uuid;
      if not found then
        raise exception 'Formule de cartons inconnue.' using errcode = 'P0001';
      end if;
      insert into public.lignes_vente (vente_id, formule_id, libelle, quantite, prix_unitaire_cents, nb_cartons)
      values (v_vente.id, v_formule.id, v_formule.nom, v_quantite, v_formule.prix_cents, v_formule.nb_cartons * v_quantite);
      v_total := v_total + v_formule.prix_cents * v_quantite;
    else
      select * into v_produit from public.produits
       where id = (v_ligne ->> 'produit_id')::uuid and evenement_id = v_evenement;
      if not found then
        raise exception 'Produit inconnu.' using errcode = 'P0001';
      end if;
      insert into public.lignes_vente (vente_id, produit_id, libelle, quantite, prix_unitaire_cents)
      values (v_vente.id, v_produit.id, v_produit.nom, v_quantite, v_produit.prix_cents);
      perform public._stock_ligne(v_produit.id, v_quantite, -1, v_vente.id, 'vente');
      v_total := v_total + v_produit.prix_cents * v_quantite;
    end if;
  end loop;

  update public.ventes set total_cents = v_total where id = v_vente.id;
  return jsonb_build_object('id', v_vente.id, 'deja_enregistree', false, 'total_cents', v_total);
end;
$$;

-- Annulation : remet en stock les produits de la buvette.
create or replace function public.annuler_vente(p_vente_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.ventes;
  v_derniere uuid;
  l record;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into v from public.ventes where id = p_vente_id for update;
  if not found or v.annulee then
    return false;
  end if;
  if not public.est_bureau() then
    select id into v_derniere from public.ventes
     where cree_par = auth.uid() and caisse = v.caisse and evenement_id = v.evenement_id and not annulee
     order by enregistre_le desc limit 1;
    if v.cree_par is distinct from auth.uid() or v_derniere is distinct from v.id or v.enregistre_le < now() - interval '15 minutes' then
      raise exception 'Seule votre dernière vente des 15 dernières minutes peut être annulée. Demandez au bureau.' using errcode = 'P0001';
    end if;
  end if;
  update public.ventes set annulee = true, annulee_le = now(), annulee_par = auth.uid() where id = v.id;
  for l in select produit_id, quantite from public.lignes_vente where vente_id = v.id and produit_id is not null loop
    perform public._stock_ligne(l.produit_id, l.quantite, 1, v.id, 'annulation');
  end loop;
  return true;
end;
$$;

-- Repas : menus et réservations ---------------------------------------------------

create table public.menus_repas (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 60),
  prix_cents integer not null check (prix_cents >= 0),
  actif boolean not null default true,
  ordre integer not null default 0,
  cree_le timestamptz not null default now()
);

alter table public.menus_repas enable row level security;

create policy "menus_repas : les membres lisent" on public.menus_repas
  for select to authenticated using ((select public.est_membre()));
create policy "menus_repas : le bureau écrit" on public.menus_repas
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

-- Origine d'une réservation. Seule la saisie par le bureau existe en V1 ; les autres sont prévues
-- pour un futur formulaire public ou un import HelloAsso (avec reference_externe).
create type public.source_reservation as enum ('bureau', 'formulaire', 'helloasso');

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 120),
  telephone text check (length(telephone) <= 40),
  email text check (length(email) <= 200),
  couverts integer not null check (couverts between 1 and 200),
  montant_cents integer not null default 0 check (montant_cents >= 0),
  paye boolean not null default false,
  mode_paiement public.mode_paiement,
  -- Qui a noté le paiement, et quand (bureau à la saisie, ou accueil à l'arrivée).
  paye_le timestamptz,
  paye_par_nom text,
  notes text check (length(notes) <= 1000),
  arrive boolean not null default false,
  arrive_le timestamptz,
  arrive_par_nom text,
  source public.source_reservation not null default 'bureau',
  reference_externe text,
  demo boolean not null default false,
  cree_par uuid references public.profils (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (not paye or mode_paiement is not null),
  unique (source, reference_externe)
);

create index reservations_evenement on public.reservations (evenement_id, nom);

create table public.reservation_lignes (
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  menu_id uuid not null references public.menus_repas (id),
  quantite integer not null check (quantite between 1 and 200),
  primary key (reservation_id, menu_id)
);

alter table public.reservations enable row level security;
alter table public.reservation_lignes enable row level security;

-- Coordonnées : le bureau seulement. Les bénévoles passent par liste_arrivees(), sans coordonnées.
create policy "reservations : le bureau lit" on public.reservations
  for select to authenticated using ((select public.est_bureau()));
create policy "reservations : le bureau supprime" on public.reservations
  for delete to authenticated using ((select public.est_bureau()));
create policy "reservation_lignes : le bureau lit" on public.reservation_lignes
  for select to authenticated using ((select public.est_bureau()));

-- Crée ou modifie une réservation (bureau). Couverts et montant sont calculés à partir des menus.
create function public.enregistrer_reservation(
  p_id uuid,
  p_nom text,
  p_telephone text,
  p_email text,
  p_lignes jsonb,
  p_paye boolean,
  p_mode public.mode_paiement,
  p_notes text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_evenement uuid := public.evenement_courant();
  v_id uuid := p_id;
  v_ligne jsonb;
  v_menu public.menus_repas;
  v_quantite integer;
  v_couverts integer := 0;
  v_montant integer := 0;
  v_nom text;
begin
  if not public.est_bureau() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if v_evenement is null then
    raise exception 'Aucun événement en cours.' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_nom), '') = '' then
    raise exception 'Indiquez le nom de la réservation.' using errcode = 'P0001';
  end if;
  if p_paye and p_mode is null then
    raise exception 'Indiquez le mode de paiement.' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_lignes) <> 'array' then
    raise exception 'Menus invalides.' using errcode = 'P0001';
  end if;

  -- Contrôle des lignes avant toute écriture.
  for v_ligne in select * from jsonb_array_elements(p_lignes) loop
    v_quantite := coalesce((v_ligne ->> 'quantite')::integer, 0);
    continue when v_quantite = 0;
    select * into v_menu from public.menus_repas where id = (v_ligne ->> 'menu_id')::uuid and evenement_id = v_evenement;
    if not found or v_quantite < 0 or v_quantite > 200 then
      raise exception 'Menu ou quantité invalide.' using errcode = 'P0001';
    end if;
    v_couverts := v_couverts + v_quantite;
    v_montant := v_montant + v_quantite * v_menu.prix_cents;
  end loop;
  if v_couverts < 1 then
    raise exception 'Indiquez au moins un couvert.' using errcode = 'P0001';
  end if;

  select nom into v_nom from public.profils where id = auth.uid();

  if v_id is null then
    insert into public.reservations (evenement_id, nom, telephone, email, couverts, montant_cents, paye, mode_paiement,
                                     paye_le, paye_par_nom, notes, cree_par)
    values (v_evenement, trim(p_nom), nullif(trim(p_telephone), ''), nullif(trim(p_email), ''), v_couverts, v_montant,
            p_paye, case when p_paye then p_mode end, case when p_paye then now() end, case when p_paye then v_nom end,
            nullif(trim(p_notes), ''), auth.uid())
    returning id into v_id;
  else
    update public.reservations
       set nom = trim(p_nom), telephone = nullif(trim(p_telephone), ''), email = nullif(trim(p_email), ''),
           couverts = v_couverts, montant_cents = v_montant, paye = p_paye,
           mode_paiement = case when p_paye then p_mode end,
           paye_le = case when not p_paye then null when paye then paye_le else now() end,
           paye_par_nom = case when not p_paye then null when paye then paye_par_nom else v_nom end,
           notes = nullif(trim(p_notes), ''), modifie_le = now()
     where id = v_id and evenement_id = v_evenement;
    if not found then
      raise exception 'Réservation introuvable.' using errcode = 'P0001';
    end if;
    delete from public.reservation_lignes where reservation_id = v_id;
  end if;

  insert into public.reservation_lignes (reservation_id, menu_id, quantite)
  select v_id, (l ->> 'menu_id')::uuid, sum((l ->> 'quantite')::integer)
    from jsonb_array_elements(p_lignes) l
   where coalesce((l ->> 'quantite')::integer, 0) > 0
   group by (l ->> 'menu_id')::uuid;

  return v_id;
end;
$$;

revoke execute on function public.enregistrer_reservation(uuid, text, text, text, jsonb, boolean, public.mode_paiement, text) from public, anon;
grant execute on function public.enregistrer_reservation(uuid, text, text, text, jsonb, boolean, public.mode_paiement, text) to authenticated;

-- Liste du jour J pour l'accueil : nom, couverts, menus, paiement. Jamais de téléphone, de mail ni de notes.
create function public.liste_arrivees()
returns table (
  id uuid,
  nom text,
  couverts integer,
  menus text,
  montant_cents integer,
  paye boolean,
  arrive boolean,
  arrive_le timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.nom, r.couverts,
         coalesce((select string_agg(rl.quantite || ' ' || m.nom, ', ' order by m.ordre, m.nom)
                     from public.reservation_lignes rl join public.menus_repas m on m.id = rl.menu_id
                    where rl.reservation_id = r.id), ''),
         r.montant_cents, r.paye, r.arrive, r.arrive_le
    from public.reservations r
   where public.est_membre() and r.evenement_id = public.evenement_courant()
   order by lower(r.nom);
$$;

revoke execute on function public.liste_arrivees() from public, anon;
grant execute on function public.liste_arrivees() to authenticated;

-- Pointage à l'arrivée (membres). Avec p_mode, une réservation non payée est notée payée sur place,
-- seulement au moment du pointage, avec le nom de la personne qui encaisse. Dépointer (erreur de ligne)
-- ne touche jamais au paiement : seul le bureau corrige un paiement, depuis la fiche de réservation.
create function public.pointer_arrivee(p_reservation_id uuid, p_arrive boolean, p_mode public.mode_paiement default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom text;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if p_mode is not null and not p_arrive then
    raise exception 'Le paiement sur place se note au pointage de l''arrivée.' using errcode = 'P0001';
  end if;
  select nom into v_nom from public.profils where id = auth.uid();
  update public.reservations
     set arrive = p_arrive,
         arrive_le = case when p_arrive then coalesce(arrive_le, now()) end,
         arrive_par_nom = case when p_arrive then coalesce(arrive_par_nom, v_nom) end,
         paye = paye or p_mode is not null,
         mode_paiement = case when not paye and p_mode is not null then p_mode else mode_paiement end,
         paye_le = case when not paye and p_mode is not null then now() else paye_le end,
         paye_par_nom = case when not paye and p_mode is not null then v_nom else paye_par_nom end,
         modifie_le = now()
   where id = p_reservation_id and evenement_id = public.evenement_courant();
  return found;
end;
$$;

revoke execute on function public.pointer_arrivee(uuid, boolean, public.mode_paiement) from public, anon;
grant execute on function public.pointer_arrivee(uuid, boolean, public.mode_paiement) to authenticated;

-- Suppression d'un événement : les réservations partent avant les menus qu'elles citent.
create or replace function public.evenements_avant_suppression()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('loto.suppression_partie', 'oui', true);
  delete from public.lots_partie l using public.parties p where l.partie_id = p.id and p.evenement_id = old.id;
  delete from public.enveloppes where evenement_id = old.id;
  delete from public.recompenses where evenement_id = old.id;
  perform set_config('loto.suppression_partie', '', true);
  delete from public.reservations where evenement_id = old.id;
  return old;
end;
$$;
