-- Module 1 : tombola à enveloppes.
-- Événements, réglages, catégories, mots-clés, donateurs, récompenses, enveloppes.

-- Événements et réglages ---------------------------------------------------

create table public.evenements (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(trim(nom)) between 1 and 120),
  date_evenement date,
  type text,
  prix_enveloppe_cents integer not null default 0 check (prix_enveloppe_cents >= 0),
  -- Saisi en fin de soirée pour le bilan (les enveloppes vendues ne sont pas toutes réclamées).
  enveloppes_vendues integer check (enveloppes_vendues >= 0),
  demo boolean not null default false,
  cree_le timestamptz not null default now()
);

alter table public.evenements enable row level security;

create policy "evenements : les membres lisent" on public.evenements
  for select to authenticated using ((select public.est_membre()));
create policy "evenements : le bureau crée" on public.evenements
  for insert to authenticated with check ((select public.est_bureau()));
create policy "evenements : le bureau modifie" on public.evenements
  for update to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));
create policy "evenements : le bureau supprime" on public.evenements
  for delete to authenticated using ((select public.est_bureau()));

create table public.reglages (
  id boolean primary key default true check (id),
  seuil_super_lot_cents integer not null default 10000 check (seuil_super_lot_cents > 0),
  evenement_courant_id uuid references public.evenements (id) on delete set null
);

insert into public.reglages (id) values (true);

alter table public.reglages enable row level security;

create policy "reglages : les membres lisent" on public.reglages
  for select to authenticated using ((select public.est_membre()));
create policy "reglages : le bureau modifie" on public.reglages
  for update to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

create function public.evenement_courant()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select evenement_courant_id from public.reglages where id
$$;

revoke execute on function public.evenement_courant() from public, anon;
grant execute on function public.evenement_courant() to authenticated;

-- Catégories et mots-clés --------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  lettre text not null unique check (lettre ~ '^[A-Z]$'),
  nom text not null check (length(trim(nom)) between 1 and 60),
  -- Ordre de recherche des mots-clés (plus petit = prioritaire).
  priorite integer not null default 100,
  -- Catégorie attribuée automatiquement au-dessus du seuil de valeur.
  super_lot boolean not null default false
);

create unique index categories_un_seul_super_lot on public.categories (super_lot) where super_lot;

alter table public.categories enable row level security;

create policy "categories : les membres lisent" on public.categories
  for select to authenticated using ((select public.est_membre()));
create policy "categories : le bureau écrit" on public.categories
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

create table public.mots_cles (
  id uuid primary key default gen_random_uuid(),
  categorie_id uuid not null references public.categories (id) on delete cascade,
  mot text not null check (length(trim(mot)) between 1 and 60),
  unique (categorie_id, mot)
);

alter table public.mots_cles enable row level security;

create policy "mots_cles : les membres lisent" on public.mots_cles
  for select to authenticated using ((select public.est_membre()));
create policy "mots_cles : le bureau écrit" on public.mots_cles
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

-- Valeurs par défaut (données de référence, pas de la démo).
insert into public.categories (lettre, nom, priorite, super_lot) values
  ('A', 'Jouets', 7, false),
  ('B', 'Alimentaire', 4, false),
  ('C', 'Maison / déco', 9, false),
  ('D', 'Beauté / bien-être', 3, false),
  ('E', 'Sport', 8, false),
  ('F', 'Bon d''achat', 1, false),
  ('G', 'Expérience / sortie', 2, false),
  ('H', 'Électroménager', 6, false),
  ('I', 'High-tech', 5, false),
  ('J', 'Super lot', 0, true);

insert into public.mots_cles (categorie_id, mot)
select c.id, m.mot
from public.categories c
join (values
  ('F', 'bon d''achat'), ('F', 'carte cadeau'), ('F', 'bon cadeau'),
  ('G', 'restaurant'), ('G', 'cinéma'), ('G', 'billet'), ('G', 'entrée'), ('G', 'séjour'), ('G', 'week-end'), ('G', 'parc'),
  ('D', 'massage'), ('D', 'spa'), ('D', 'parfum'), ('D', 'coffret beauté'), ('D', 'soin'),
  ('B', 'champagne'), ('B', 'vin'), ('B', 'bouteille'), ('B', 'chocolat'), ('B', 'panier garni'), ('B', 'foie gras'),
  ('I', 'tablette'), ('I', 'enceinte'), ('I', 'casque'), ('I', 'écouteurs'), ('I', 'téléphone'), ('I', 'montre'), ('I', 'télé'), ('I', 'console'),
  ('H', 'robot'), ('H', 'cafetière'), ('H', 'machine'), ('H', 'aspirateur'), ('H', 'grille-pain'), ('H', 'blender'), ('H', 'friteuse'),
  ('A', 'jouet'), ('A', 'peluche'), ('A', 'lego'), ('A', 'jeu de société'), ('A', 'puzzle'), ('A', 'poupée'),
  ('E', 'ballon'), ('E', 'maillot'), ('E', 'raquette'), ('E', 'vélo'),
  ('C', 'plaid'), ('C', 'bougie'), ('C', 'cadre'), ('C', 'vase'), ('C', 'coussin'), ('C', 'lampe')
) as m (lettre, mot) on m.lettre = c.lettre;

-- Donateurs (coordonnées : bureau seulement) ------------------------------

create table public.donateurs (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(trim(nom)) between 1 and 120),
  contact text,
  telephone text,
  email text,
  adresse text,
  notes text,
  demo boolean not null default false,
  cree_le timestamptz not null default now()
);

alter table public.donateurs enable row level security;

create policy "donateurs : bureau seulement" on public.donateurs
  for all to authenticated using ((select public.est_bureau())) with check ((select public.est_bureau()));

-- Récompenses --------------------------------------------------------------

create type public.jeu as enum ('tombola', 'loto');
create type public.statut_collecte as enum ('a_recuperer', 'recu');

create table public.recompenses (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  nom text not null check (length(trim(nom)) between 1 and 160),
  -- null : « À classer ».
  categorie_id uuid references public.categories (id) on delete restrict,
  categorie_forcee boolean not null default false,
  valeur_cents integer check (valeur_cents >= 0),
  quantite integer not null default 1 check (quantite between 1 and 1000),
  jeu public.jeu not null default 'tombola',
  donateur_id uuid references public.donateurs (id) on delete set null,
  photo_path text,
  collecte public.statut_collecte not null default 'a_recuperer',
  remerciement_envoye boolean not null default false,
  notes text,
  cree_par uuid references public.profils (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);

create index recompenses_evenement on public.recompenses (evenement_id);
create index recompenses_donateur on public.recompenses (donateur_id);

alter table public.recompenses enable row level security;

create policy "recompenses : les membres lisent" on public.recompenses
  for select to authenticated using ((select public.est_membre()));
create policy "recompenses : les membres créent" on public.recompenses
  for insert to authenticated with check ((select public.est_membre()));
create policy "recompenses : les membres modifient" on public.recompenses
  for update to authenticated using ((select public.est_membre())) with check ((select public.est_membre()));
create policy "recompenses : le bureau supprime" on public.recompenses
  for delete to authenticated using ((select public.est_bureau()));

-- Un bénévole ne peut pas rattacher ou changer un donateur (il ne voit pas la table).
create function public.recompenses_avant_ecriture()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.evenement_id <> old.evenement_id then
      raise exception 'Une récompense ne peut pas changer d''événement.' using errcode = 'P0001';
    end if;
    new.modifie_le := now();
  end if;
  if auth.uid() is not null and not public.est_bureau() then
    if tg_op = 'INSERT' then
      new.donateur_id := null;
    elsif new.donateur_id is distinct from old.donateur_id then
      new.donateur_id := old.donateur_id;
    end if;
  end if;
  -- L'auteur est toujours la personne connectée et ne change plus ensuite.
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.cree_par := auth.uid();
    end if;
  else
    new.cree_par := old.cree_par;
  end if;
  return new;
end;
$$;

create trigger recompenses_avant_ecriture
  before insert or update on public.recompenses
  for each row execute function public.recompenses_avant_ecriture();

-- Enveloppes ---------------------------------------------------------------

create type public.statut_enveloppe as enum ('creee', 'imprimee', 'remise');

create table public.compteurs_enveloppes (
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  lettre text not null,
  dernier_numero integer not null default 0,
  primary key (evenement_id, lettre)
);

-- Aucune policy : accessible seulement par les fonctions security definer.
alter table public.compteurs_enveloppes enable row level security;

create table public.enveloppes (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references public.evenements (id) on delete cascade,
  recompense_id uuid not null references public.recompenses (id) on delete restrict,
  lettre text not null check (lettre ~ '^[A-Z]$'),
  numero integer not null check (numero > 0),
  suffixe text not null check (suffixe ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ]{3}$'),
  code text generated always as (lettre || numero::text || '-' || suffixe) stored,
  statut public.statut_enveloppe not null default 'creee',
  imprimee_le timestamptz,
  remise_le timestamptz,
  remise_par uuid references public.profils (id) on delete set null,
  -- Copie du nom : un bénévole ne peut pas lire les profils des autres.
  remise_par_nom text,
  cree_le timestamptz not null default now(),
  unique (evenement_id, lettre, numero),
  unique (evenement_id, code)
);

create index enveloppes_recompense on public.enveloppes (recompense_id);
create index enveloppes_remise on public.enveloppes (evenement_id, remise_le desc) where statut = 'remise';

alter table public.enveloppes enable row level security;

-- Lecture pour tous les membres ; écriture uniquement par les fonctions ci-dessous.
create policy "enveloppes : les membres lisent" on public.enveloppes
  for select to authenticated using ((select public.est_membre()));

-- Alphabet du suffixe : sans O, I, L (ni chiffres).
create function public.suffixe_aleatoire()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ';
  v_octets bytea := extensions.gen_random_bytes(3);
  v_resultat text := '';
begin
  for i in 0..2 loop
    v_resultat := v_resultat || substr(v_alphabet, (get_byte(v_octets, i) % length(v_alphabet)) + 1, 1);
  end loop;
  return v_resultat;
end;
$$;

-- Aligne les enveloppes d'une récompense sur sa quantité, son jeu et sa catégorie.
-- Ne supprime jamais une enveloppe imprimée ou remise. Ne modifie jamais un code existant.
create function public.synchroniser_enveloppes(p_recompense_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.recompenses;
  v_lettre text;
  v_cible integer;
  v_existantes integer;
  v_bloquees integer;
  v_a_creer integer;
  v_a_supprimer integer;
  v_dernier integer;
begin
  select * into r from public.recompenses where id = p_recompense_id for update;
  if not found then
    return;
  end if;

  select c.lettre into v_lettre from public.categories c where c.id = r.categorie_id;

  -- Pas d'enveloppe pour le loto ni pour une récompense « À classer ».
  v_cible := case when r.jeu = 'tombola' and v_lettre is not null then r.quantite else 0 end;

  -- Changement de catégorie : les enveloppes libres de l'ancienne lettre sont retirées.
  if v_lettre is not null then
    delete from public.enveloppes e
     where e.recompense_id = r.id and e.statut = 'creee' and e.lettre <> v_lettre;
  end if;

  select count(*), count(*) filter (where e.statut <> 'creee')
    into v_existantes, v_bloquees
    from public.enveloppes e
   where e.recompense_id = r.id;

  if v_existantes > v_cible then
    v_a_supprimer := v_existantes - v_cible;
    if v_existantes - v_bloquees < v_a_supprimer then
      raise exception using
        errcode = 'P0001',
        message = format(
          '« %s » : %s enveloppe(s) déjà imprimée(s) ou remise(s). Impossible de descendre en dessous de %s.',
          r.nom, v_bloquees, v_bloquees),
        hint = 'enveloppes_bloquees';
    end if;
    -- On retire les plus récentes.
    delete from public.enveloppes e
     where e.id in (
       select id from public.enveloppes
        where recompense_id = r.id and statut = 'creee'
        order by numero desc
        limit v_a_supprimer
     );
  elsif v_existantes < v_cible then
    v_a_creer := v_cible - v_existantes;
    -- Réservation atomique d'un bloc de numéros pour (événement, lettre).
    insert into public.compteurs_enveloppes as c (evenement_id, lettre, dernier_numero)
    values (r.evenement_id, v_lettre, v_a_creer)
    on conflict (evenement_id, lettre)
      do update set dernier_numero = c.dernier_numero + excluded.dernier_numero
    returning c.dernier_numero into v_dernier;

    insert into public.enveloppes (evenement_id, recompense_id, lettre, numero, suffixe)
    select r.evenement_id, r.id, v_lettre, n, public.suffixe_aleatoire()
      from generate_series(v_dernier - v_a_creer + 1, v_dernier) as n;
  end if;
end;
$$;

revoke execute on function public.synchroniser_enveloppes(uuid) from public, anon, authenticated;

create function public.recompenses_apres_ecriture()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.synchroniser_enveloppes(new.id);
  return null;
end;
$$;

create trigger recompenses_apres_insertion
  after insert on public.recompenses
  for each row execute function public.recompenses_apres_ecriture();

create trigger recompenses_apres_modification
  after update of quantite, jeu, categorie_id on public.recompenses
  for each row execute function public.recompenses_apres_ecriture();

-- Suppression d'une récompense : seulement si aucune enveloppe n'est imprimée ou remise.
create function public.recompenses_avant_suppression()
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
  delete from public.enveloppes where recompense_id = old.id;
  return old;
end;
$$;

create trigger recompenses_avant_suppression
  before delete on public.recompenses
  for each row execute function public.recompenses_avant_suppression();

-- Impression ---------------------------------------------------------------

create function public.marquer_imprimees(p_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nombre integer;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  update public.enveloppes
     set statut = 'imprimee', imprimee_le = now()
   where id = any (p_ids) and statut = 'creee';
  get diagnostics v_nombre = row_count;
  return v_nombre;
end;
$$;

revoke execute on function public.marquer_imprimees(uuid[]) from public, anon;
grant execute on function public.marquer_imprimees(uuid[]) to authenticated;

-- Remise au stand ----------------------------------------------------------

-- Normalise une saisie : majuscules, sans espaces, tiret ajouté avant les 3 dernières lettres.
create function public.normaliser_code(p_saisie text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when v ~ '^[A-Z][0-9]+[A-Z]{3}$' then regexp_replace(v, '^([A-Z][0-9]+)([A-Z]{3})$', '\1-\2')
    else v
  end
  from (select upper(regexp_replace(coalesce(p_saisie, ''), '[^A-Za-z0-9]', '', 'g')) as v) s
$$;

-- Remet le lot d'une enveloppe. Atomique : un code ne peut être remis qu'une fois,
-- même si deux bénévoles valident au même instant (verrou de ligne sur l'update).
create function public.claim_envelope(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text := public.normaliser_code(p_code);
  v_evenement uuid := public.evenement_courant();
  v_nom_membre text;
  e public.enveloppes;
begin
  if not public.est_membre() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;

  select nom into v_nom_membre from public.profils where id = auth.uid();

  update public.enveloppes
     set statut = 'remise', remise_le = now(), remise_par = auth.uid(), remise_par_nom = v_nom_membre
   where evenement_id = v_evenement and code = v_code and statut <> 'remise'
  returning * into e;

  if found then
    return jsonb_build_object(
      'statut', 'ok',
      'code', e.code,
      'recompense_id', e.recompense_id,
      'remise_le', e.remise_le,
      'remise_par_nom', e.remise_par_nom
    );
  end if;

  select * into e from public.enveloppes where evenement_id = v_evenement and code = v_code;
  if found then
    return jsonb_build_object(
      'statut', 'deja_remise',
      'code', e.code,
      'recompense_id', e.recompense_id,
      'remise_le', e.remise_le,
      'remise_par_nom', e.remise_par_nom
    );
  end if;

  return jsonb_build_object('statut', 'inconnu', 'code', v_code);
end;
$$;

revoke execute on function public.claim_envelope(text) from public, anon;
grant execute on function public.claim_envelope(text) to authenticated;

-- Annulation d'une remise faite par erreur (bureau seulement).
create function public.annuler_remise(p_code text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.est_bureau() then
    raise exception 'Réservé au bureau.' using errcode = '42501';
  end if;
  update public.enveloppes
     set statut = case when imprimee_le is null then 'creee'::public.statut_enveloppe else 'imprimee' end,
         remise_le = null, remise_par = null, remise_par_nom = null
   where evenement_id = public.evenement_courant()
     and code = public.normaliser_code(p_code)
     and statut = 'remise';
  return found;
end;
$$;

revoke execute on function public.annuler_remise(text) from public, anon;
grant execute on function public.annuler_remise(text) to authenticated;

-- Photos -------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "photos : les membres lisent" on storage.objects
  for select to authenticated using (bucket_id = 'photos' and (select public.est_membre()));
create policy "photos : les membres ajoutent" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and (select public.est_membre()));
create policy "photos : les membres remplacent" on storage.objects
  for update to authenticated using (bucket_id = 'photos' and (select public.est_membre()));
create policy "photos : les membres suppriment" on storage.objects
  for delete to authenticated using (bucket_id = 'photos' and (select public.est_membre()));
