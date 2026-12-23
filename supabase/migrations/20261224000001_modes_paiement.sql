-- Retours de recette : deux nouveaux modes de paiement.
-- « helloasso » : cartons déjà payés en ligne (réservation HelloAsso), saisis à la caisse.
-- « offert » : article donné (bénévoles, proches). Le stock est décompté, la recette non.
-- Seuls dans leur fichier : une valeur d'enum ajoutée ne peut pas servir dans la même transaction.

alter type public.mode_paiement add value if not exists 'helloasso';
alter type public.mode_paiement add value if not exists 'offert';
