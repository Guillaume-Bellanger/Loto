-- Données de démonstration. À supprimer avec supabase/demo/supprimer.sql (npm run demo:supprimer).
-- Utilisable aussi depuis l'éditeur SQL de Supabase (copier-coller).
-- Les 6 produits de buvette seront ajoutés avec le module 3 (la table n'existe pas encore).

do $$
declare
  v_ev uuid;
  v_cave uuid;
  v_jouets uuid;
  v_spa uuid;
  c record;
begin
  if exists (select 1 from public.evenements where demo) then
    raise notice 'La démo existe déjà : rien à faire.';
    return;
  end if;

  insert into public.evenements (nom, date_evenement, type, prix_enveloppe_cents, demo)
  values ('Démonstration', current_date + 30, 'Loto et tombola', 200, true)
  returning id into v_ev;

  insert into public.donateurs (nom, contact, telephone, email, demo) values
    ('Cave du Village (démo)', 'Mme Martin', '01 23 45 67 89', 'cave@exemple.fr', true) returning id into v_cave;
  insert into public.donateurs (nom, contact, demo) values
    ('Magasin de jouets (démo)', 'M. Petit', true) returning id into v_jouets;
  insert into public.donateurs (nom, email, demo) values
    ('Institut Zen (démo)', 'contact@zen.exemple.fr', true) returning id into v_spa;

  insert into public.recompenses (evenement_id, nom, categorie_id, valeur_cents, quantite, jeu, donateur_id, collecte, notes)
  select v_ev, r.nom, (select id from public.categories where lettre = r.lettre), r.valeur, r.quantite, r.jeu::public.jeu, r.donateur, r.collecte::public.statut_collecte, r.notes
  from (values
    ('Bouteille de vin rouge', 'B', 1200, 12, 'tombola', v_cave, 'recu', null),
    ('Boîte de chocolats', 'B', 900, 6, 'tombola', null::uuid, 'recu', null),
    ('Peluche ours', 'A', 1500, 4, 'tombola', v_jouets, 'recu', null),
    ('Jeu de société familial', 'A', 2500, 2, 'tombola', v_jouets, 'a_recuperer', 'À récupérer au magasin samedi'),
    ('Bougie parfumée', 'C', 800, 5, 'tombola', null, 'recu', null),
    ('Bon d''achat restaurant 30 €', 'F', 3000, 2, 'tombola', null, 'recu', null),
    ('Week-end spa pour deux', 'J', 25000, 1, 'tombola', v_spa, 'recu', 'Super lot : valeur au-dessus du seuil'),
    ('Objet mystère', null, 500, 3, 'tombola', null, 'recu', 'Sans mot-clé : reste à classer'),
    ('Cafetière à capsules', 'H', 8000, 1, 'loto', null, 'recu', null),
    ('Enceinte bluetooth', 'I', 6000, 1, 'loto', null, 'a_recuperer', null)
  ) as r (nom, lettre, valeur, quantite, jeu, donateur, collecte, notes);

  update public.reglages set evenement_courant_id = v_ev where id and evenement_courant_id is null;

  for c in select count(*) as n from public.enveloppes where evenement_id = v_ev loop
    raise notice 'Démo créée : 10 récompenses, % enveloppes.', c.n;
  end loop;
end;
$$;
