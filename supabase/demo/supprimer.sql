-- Supprime toutes les données de démonstration (événements et donateurs marqués demo).
-- La suppression d'un événement retire ses récompenses, enveloppes, parties, lots et ventes.
begin;

update public.reglages set evenement_courant_id = null
 where evenement_courant_id in (select id from public.evenements where demo);

delete from public.evenements where demo;

-- Un donateur de démo rattaché à une vraie récompense est conservé.
delete from public.donateurs d
 where d.demo and not exists (select 1 from public.recompenses r where r.donateur_id = d.id);

delete from public.formules_cartons where nom like '%(démo)';

commit;
