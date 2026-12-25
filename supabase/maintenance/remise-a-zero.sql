-- Remise à zéro avant les vraies données.
-- À lancer une seule fois dans Supabase (SQL Editor). IRRÉVERSIBLE.
--
-- Supprime : tous les événements (démo et essais de recette) avec leurs lots, enveloppes, parties,
-- ventes, produits de buvette, stock, menus et réservations ; tous les donateurs ; les formules de cartons.
-- Garde : les membres et leurs invitations, les catégories et mots-clés de la tombola, les réglages généraux.
-- Les photos (Storage, dossier « photos ») se vident à part, depuis le tableau de bord Supabase.
begin;

update public.reglages set evenement_courant_id = null;

-- Les lots remis et les enveloppes bloquent la suppression directe des récompenses : on les retire d'abord.
delete from public.lots_partie;
delete from public.enveloppes;
delete from public.evenements;  -- et, en cascade, tout ce qui en dépend
delete from public.donateurs;
delete from public.formules_cartons;

-- Contrôle : tout doit être à 0, sauf les membres.
select
  (select count(*) from public.evenements) as evenements,
  (select count(*) from public.recompenses) as recompenses,
  (select count(*) from public.ventes) as ventes,
  (select count(*) from public.produits) as produits,
  (select count(*) from public.reservations) as reservations,
  (select count(*) from public.donateurs) as donateurs,
  (select count(*) from public.formules_cartons) as formules,
  (select count(*) from public.profils) as membres_gardes;

commit;
