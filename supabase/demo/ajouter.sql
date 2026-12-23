-- Données de démonstration. À supprimer avec supabase/demo/supprimer.sql (npm run demo:supprimer).
-- Utilisable aussi depuis l'éditeur SQL de Supabase (copier-coller).

do $$
declare
  v_ev uuid;
  v_cave uuid;
  v_jouets uuid;
  v_spa uuid;
  v_menu uuid;
  v_adulte uuid;
  v_enfant uuid;
  v_resa uuid;
  c record;
begin
  if exists (select 1 from public.evenements where demo) then
    raise notice 'La démo existe déjà : rien à faire.';
    return;
  end if;

  insert into public.evenements (nom, date_evenement, type, prix_enveloppe_cents, cartons_stock, demo)
  values ('Démonstration', current_date + 30, 'Loto et tombola', 200, 300, true)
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
    ('Enceinte bluetooth', 'I', 6000, 1, 'loto', null, 'a_recuperer', null),
    ('Panier garni', 'B', 4000, 2, 'loto', v_cave, 'recu', null),
    ('Robot pâtissier', 'H', 15000, 1, 'loto', null, 'recu', null)
  ) as r (nom, lettre, valeur, quantite, jeu, donateur, collecte, notes);

  -- Loto : 3 parties, avec des lots affectés.
  insert into public.parties (evenement_id, numero, nom) values
    (v_ev, 1, null), (v_ev, 2, 'Partie des enfants'), (v_ev, 3, 'Grande partie finale');
  insert into public.lots_partie (partie_id, recompense_id, rang, ordre)
  select p.id, r.id, l.rang::public.rang_loto, l.ordre
  from (values
    (1, 'Panier garni', 'quine', 1),
    (1, 'Enceinte bluetooth', 'carton_plein', 1),
    (2, 'Panier garni', 'quine', 1),
    (2, 'Cafetière à capsules', 'carton_plein', 1),
    (3, 'Robot pâtissier', 'carton_plein', 1)
  ) as l (numero, nom, rang, ordre)
  join public.parties p on p.evenement_id = v_ev and p.numero = l.numero
  join public.recompenses r on r.evenement_id = v_ev and r.nom = l.nom;

  -- Formules de cartons (globales, reconnaissables au suffixe « (démo) »).
  if not exists (select 1 from public.formules_cartons where nom like '%(démo)') then
    insert into public.formules_cartons (nom, nb_cartons, prix_cents, ordre) values
      ('1 carton (démo)', 1, 400, 1),
      ('3 cartons (démo)', 3, 1000, 2),
      ('6 cartons (démo)', 6, 1800, 3),
      ('Plaque de 12 (démo)', 12, 3000, 4);
  end if;

  -- Buvette : 6 produits, dont un menu qui décompte ses composants.
  insert into public.produits (evenement_id, nom, categorie, prix_cents, stock, seuil_alerte, stock_prevu, ordre) values
    (v_ev, 'Coca 33 cl', 'boissons', 150, 30, 10, 48, 1),
    (v_ev, 'Eau 50 cl', 'boissons', 100, 8, 10, 48, 2),
    (v_ev, 'Café', 'boissons', 100, null, null, null, 3),
    (v_ev, 'Sandwich jambon', 'sale', 350, 20, 5, 40, 1),
    (v_ev, 'Part de gâteau', 'sucre', 200, 16, 4, 24, 1);
  insert into public.produits (evenement_id, nom, categorie, prix_cents, ordre)
  values (v_ev, 'Menu sandwich + boisson', 'repas', 450, 1) returning id into v_menu;
  insert into public.produit_composants (produit_id, composant_id)
  select v_menu, id from public.produits where evenement_id = v_ev and nom in ('Sandwich jambon', 'Coca 33 cl');

  -- Repas : 2 menus, 3 réservations fictives.
  insert into public.menus_repas (evenement_id, nom, prix_cents, ordre) values (v_ev, 'Adulte', 1500, 1) returning id into v_adulte;
  insert into public.menus_repas (evenement_id, nom, prix_cents, ordre) values (v_ev, 'Enfant', 800, 2) returning id into v_enfant;
  insert into public.reservations (evenement_id, nom, telephone, couverts, montant_cents, paye, mode_paiement, paye_le, demo)
  values (v_ev, 'Famille Exemple (démo)', '06 00 00 00 01', 4, 4600, true, 'cheque', now(), true) returning id into v_resa;
  insert into public.reservation_lignes values (v_resa, v_adulte, 2), (v_resa, v_enfant, 2);
  insert into public.reservations (evenement_id, nom, email, couverts, montant_cents, demo)
  values (v_ev, 'Dupont Test (démo)', 'dupont@exemple.fr', 2, 3000, true) returning id into v_resa;
  insert into public.reservation_lignes values (v_resa, v_adulte, 2);
  insert into public.reservations (evenement_id, nom, couverts, montant_cents, notes, demo)
  values (v_ev, 'Mme Fictive (démo)', 1, 1500, 'Sans gluten', true) returning id into v_resa;
  insert into public.reservation_lignes values (v_resa, v_adulte, 1);

  update public.reglages set evenement_courant_id = v_ev where id and evenement_courant_id is null;

  for c in select count(*) as n from public.enveloppes where evenement_id = v_ev loop
    raise notice 'Démo créée : 12 récompenses, 3 parties, 4 formules, 6 produits, 3 réservations, % enveloppes.', c.n;
  end loop;
end;
$$;
