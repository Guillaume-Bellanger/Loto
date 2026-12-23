-- Droits explicites sur les tables pour les rôles de l'API.
--
-- Les projets Supabase récents peuvent être créés sans les droits par défaut
-- sur les tables du schéma public (option « exposer automatiquement les
-- nouvelles tables » désactivée). Sans ces droits, un membre connecté ne peut
-- même pas lire son propre profil.
--
-- La sécurité reste portée par la RLS, activée sur toutes les tables :
-- ces droits ne font qu'autoriser l'accès que les policies filtrent ensuite.
-- Le rôle anon (visiteur non connecté) ne reçoit aucun droit sur les tables.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Les tables créées par les prochaines migrations recevront les mêmes droits.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;

-- Même situation partout (local compris) : aucun droit direct pour anon.
revoke all on all tables in schema public from anon;
alter default privileges for role postgres in schema public
  revoke all on tables from anon;
