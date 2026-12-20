-- Module 2 : lots du loto (parties, lots par rang) et vente des cartons.
-- Les ventes sont génériques (caisse « cartons » maintenant, « buvette » au module 3).

-- Parties --------------------------------------------------------------------

create table public.parties (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  numero integer not null check (numero > 0),
  nom text check (length(trim(nom)) <= 80),
  terminee boolean not null default false,
  cree_le timestamptz not null default now(),
  unique (evenement_id, numero)
);

alter table public.parties enable row level security;

create policy "parties : les membres lisent" on public.parties
  for select to authenticated using ((select public.est_membre()));
create policy "parties : le bureau écrit" on public.parties
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

-- Le jour J, n'importe quel membre peut passer à la partie suivante.
create function public.terminer_partie(p_partie_id uuid, p_terminee boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  update public.parties set terminee = p_terminee
   where id = p_partie_id and evenement_id = public.evenement_courant();
  if not found then
    raise exception 'Partie introuvable dans l''événement en cours.' using errcode = 'P0001';
  end if;
end;
$$;

revoke execute on function public.terminer_partie(uuid, boolean) from public, anon;
grant execute on function public.terminer_partie(uuid, boolean) to authenticated;

-- Lots par partie et par rang ----------------------------------------------

create type public.rang_loto as enum ('quine', 'double_quine', 'carton_plein');

create table public.lots_partie (
  id uuid primary key default gen_random_uuid(),
  partie_id uuid not null references public.parties (id) on delete cascade,
  recompense_id uuid not null references public.recompenses (id) on delete restrict,
  rang public.rang_loto not null,
  ordre integer not null default 1,
  remis boolean not null default false,
  remis_le timestamptz,
  remis_par uuid references public.profils (id) on delete set null,
  remis_par_nom text,
  gagnant text check (length(gagnant) <= 120),
  cree_le timestamptz not null default now()
);

create index lots_partie_partie on public.lots_partie (partie_id, rang, ordre);
create index lots_partie_recompense on public.lots_partie (recompense_id);

alter table public.lots_partie enable row level security;

create policy "lots_partie : les membres lisent" on public.lots_partie
  for select to authenticated using ((select public.est_membre()));
create policy "lots_partie : le bureau crée" on public.lots_partie
  for insert to authenticated with check ((select public.est_bureau()));
create policy "lots_partie : le bureau modifie" on public.lots_partie
  for update to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));
create policy "lots_partie : le bureau supprime" on public.lots_partie
  for delete to authenticated using ((select public.est_bureau()));

-- Une récompense loto ne peut pas être affectée plus de fois que sa quantité,
-- et seulement à une partie du même événement.
create function public.lots_partie_verifier()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.recompenses;
  v_evenement uuid;
  v_affectes integer;
begin
  select * into r from public.recompenses where id = new.recompense_id for update;
  select evenement_id into v_evenement from public.parties where id = new.partie_id;

  if r.jeu <> 'loto' then
    raise exception '« % » n''est pas une récompense du loto.', r.nom using errcode = 'P0001';
  end if;
  if r.evenement_id <> v_evenement then
    raise exception '« % » appartient à un autre événement.', r.nom using errcode = 'P0001';
  end if;

  select count(*) into v_affectes from public.lots_partie
   where recompense_id = r.id and id <> new.id;
  if v_affectes + 1 > r.quantite then
    raise exception '« % » : les % exemplaire(s) sont déjà affectés à des parties.', r.nom, r.quantite
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger lots_partie_verifier
  before insert or update of recompense_id, partie_id on public.lots_partie
  for each row execute function public.lots_partie_verifier();

-- Un lot remis ne se retire pas.
create function public.lots_partie_avant_suppression()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.remis and current_setting('loto.suppression_partie', true) is distinct from 'oui' then
    raise exception 'Ce lot a déjà été remis : il ne peut pas être retiré.' using errcode = 'P0001';
  end if;
  return old;
end;
$$;

create trigger lots_partie_avant_suppression
  before delete on public.lots_partie
  for each row execute function public.lots_partie_avant_suppression();

-- Récompense loto : pas de baisse de quantité sous le nombre d'affectations,
-- pas de passage en tombola tant qu'elle est affectée.
create function public.recompenses_verifier_loto()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_affectes integer;
begin
  select count(*) into v_affectes from public.lots_partie where recompense_id = new.id;
  if v_affectes = 0 then
    return new;
  end if;
  if new.jeu <> 'loto' then
    raise exception '« % » est affectée à % lot(s) de partie : retirez-la des parties avant de la passer en tombola.', new.nom, v_affectes
      using errcode = 'P0001';
  end if;
  if new.quantite < v_affectes then
    raise exception '« % » est affectée à % partie(s) : la quantité ne peut pas descendre en dessous.', new.nom, v_affectes
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger recompenses_verifier_loto
  before update of quantite, jeu on public.recompenses
  for each row execute function public.recompenses_verifier_loto();

-- Suppression d'une récompense : on retire ses lots non remis, on bloque si un lot est remis.
create or replace function public.recompenses_avant_suppression()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_bloquees integer;
begin
  select count(*) into v_bloquees from public.enveloppes
   where recompense_id = old.id and statut <> 'creee';
  if v_bloquees > 0 then
    raise exception using
      errcode = 'P0001',
      message = format('« %s » : %s enveloppe(s) déjà imprimée(s) ou remise(s). Suppression impossible.', old.nom, v_bloquees),
      hint = 'enveloppes_bloquees';
  end if;
  if exists (select 1 from public.lots_partie where recompense_id = old.id and remis) then
    raise exception '« % » a déjà été remise au loto. Suppression impossible.', old.nom using errcode = 'P0001';
  end if;
  delete from public.lots_partie where recompense_id = old.id;
  delete from public.enveloppes where recompense_id = old.id;
  return old;
end;
$$;

-- Suppression d'un événement : la cascade ne doit pas être bloquée par les lots remis.
create function public.evenements_avant_suppression()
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
  return old;
end;
$$;

create trigger evenements_avant_suppression
  before delete on public.evenements
  for each row execute function public.evenements_avant_suppression();

-- Remise d'un lot de partie (atomique, même principe que claim_envelope).
create function public.remettre_lot(p_lot_id uuid, p_gagnant text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.lots_partie;
  v_nom text;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select nom into v_nom from public.profils where id = auth.uid();

  update public.lots_partie
     set remis = true, remis_le = now(), remis_par = auth.uid(), remis_par_nom = v_nom,
         gagnant = nullif(trim(left(p_gagnant, 120)), '')
   where id = p_lot_id and not remis
     and partie_id in (select p.id from public.parties p where p.evenement_id = public.evenement_courant())
  returning * into l;

  if found then
    return jsonb_build_object('statut', 'ok', 'remis_le', l.remis_le, 'remis_par_nom', l.remis_par_nom);
  end if;

  select lp.* into l from public.lots_partie lp join public.parties p on p.id = lp.partie_id
   where lp.id = p_lot_id and p.evenement_id = public.evenement_courant();
  if found then
    return jsonb_build_object('statut', 'deja_remis', 'remis_le', l.remis_le, 'remis_par_nom', l.remis_par_nom, 'gagnant', l.gagnant);
  end if;
  return jsonb_build_object('statut', 'inconnu');
end;
$$;

revoke execute on function public.remettre_lot(uuid, text) from public, anon;
grant execute on function public.remettre_lot(uuid, text) to authenticated;

create function public.annuler_remise_lot(p_lot_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.est_bureau() then
    raise exception 'Réservé au bureau.' using errcode = '42501';
  end if;
  update public.lots_partie
     set remis = false, remis_le = null, remis_par = null, remis_par_nom = null, gagnant = null
   where id = p_lot_id and remis;
  return found;
end;
$$;

revoke execute on function public.annuler_remise_lot(uuid) from public, anon;
grant execute on function public.annuler_remise_lot(uuid) to authenticated;

-- Formules de cartons (réglables par le bureau) --------------------------------

create table public.formules_cartons (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(trim(nom)) between 1 and 60),
  nb_cartons integer not null check (nb_cartons > 0),
  prix_cents integer not null check (prix_cents >= 0),
  actif boolean not null default true,
  ordre integer not null default 0,
  cree_le timestamptz not null default now()
);

alter table public.formules_cartons enable row level security;

create policy "formules_cartons : les membres lisent" on public.formules_cartons
  for select to authenticated using ((select public.est_membre()));
create policy "formules_cartons : le bureau écrit" on public.formules_cartons
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

-- Ventes (cartons, puis buvette) ---------------------------------------------

create type public.caisse as enum ('cartons', 'buvette');
create type public.mode_paiement as enum ('cb', 'especes', 'cheque');

create table public.ventes (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  -- Identifiant créé sur le téléphone : une vente rejouée depuis la file hors ligne n'est comptée qu'une fois.
  client_id uuid not null unique,
  caisse public.caisse not null,
  mode_paiement public.mode_paiement not null,
  total_cents integer not null check (total_cents >= 0),
  vendu_le timestamptz not null default now(),
  enregistre_le timestamptz not null default clock_timestamp(),
  cree_par uuid references public.profils (id) on delete set null,
  cree_par_nom text,
  annulee boolean not null default false,
  annulee_le timestamptz,
  annulee_par uuid references public.profils (id) on delete set null
);

create index ventes_evenement on public.ventes (evenement_id, caisse, vendu_le desc);

create table public.lignes_vente (
  id uuid primary key default gen_random_uuid(),
  vente_id uuid not null references public.ventes (id) on delete cascade,
  formule_id uuid references public.formules_cartons (id) on delete set null,
  libelle text not null,
  quantite integer not null check (quantite > 0),
  prix_unitaire_cents integer not null check (prix_unitaire_cents >= 0),
  nb_cartons integer not null default 0 check (nb_cartons >= 0)
);

create index lignes_vente_vente on public.lignes_vente (vente_id);

alter table public.ventes enable row level security;
alter table public.lignes_vente enable row level security;

-- Un bénévole voit ses ventes (pour annuler la dernière) ; le bureau voit tout. Écriture par fonctions.
create policy "ventes : les siennes ou bureau" on public.ventes
  for select to authenticated using (cree_par = (select auth.uid()) or (select public.est_bureau()));
create policy "lignes_vente : les siennes ou bureau" on public.lignes_vente
  for select to authenticated using (
    exists (select 1 from public.ventes v where v.id = vente_id and (v.cree_par = (select auth.uid()) or (select public.est_bureau())))
  );

-- Enregistre une vente. Idempotent sur p_client_id : rejouer la même vente ne crée rien de plus.
-- Les prix viennent de la base, jamais du téléphone.
create function public.enregistrer_vente(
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
    if p_caisse = 'cartons' then
      -- Une formule désactivée reste acceptée : la vente a pu être faite hors ligne avant la désactivation.
      -- Le prix vient toujours de la base, jamais du téléphone.
      select * into v_formule from public.formules_cartons where id = (v_ligne ->> 'formule_id')::uuid;
      if not found then
        raise exception 'Formule de cartons inconnue.' using errcode = 'P0001';
      end if;
      insert into public.lignes_vente (vente_id, formule_id, libelle, quantite, prix_unitaire_cents, nb_cartons)
      values (v_vente.id, v_formule.id, v_formule.nom, v_quantite, v_formule.prix_cents, v_formule.nb_cartons * v_quantite);
      v_total := v_total + v_formule.prix_cents * v_quantite;
    else
      raise exception 'Caisse non disponible.' using errcode = 'P0001';
    end if;
  end loop;

  update public.ventes set total_cents = v_total where id = v_vente.id;
  return jsonb_build_object('id', v_vente.id, 'deja_enregistree', false, 'total_cents', v_total);
end;
$$;

revoke execute on function public.enregistrer_vente(uuid, public.caisse, public.mode_paiement, jsonb, timestamptz) from public, anon;
grant execute on function public.enregistrer_vente(uuid, public.caisse, public.mode_paiement, jsonb, timestamptz) to authenticated;

-- Annule une vente : le bénévole peut annuler sa dernière vente de la caisse (moins de 15 minutes),
-- le bureau n'importe quelle vente.
create function public.annuler_vente(p_vente_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.ventes;
  v_derniere uuid;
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
  return true;
end;
$$;

revoke execute on function public.annuler_vente(uuid) from public, anon;
grant execute on function public.annuler_vente(uuid) to authenticated;
