begin;
select plan(4);

-- Toutes les tables du schéma public ont la RLS activée.
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity $$,
  'toutes les tables publiques ont la RLS'
);

-- Un membre connecté a les droits de base sur chaque table (la RLS filtre ensuite).
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and not (has_table_privilege('authenticated', c.oid, 'select')
            and has_table_privilege('authenticated', c.oid, 'insert')
            and has_table_privilege('authenticated', c.oid, 'update')
            and has_table_privilege('authenticated', c.oid, 'delete')) $$,
  'authenticated a select, insert, update, delete sur chaque table'
);

-- Un visiteur non connecté n'a aucun droit direct sur les tables.
select is_empty(
  $$ select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind = 'r'
       and (has_table_privilege('anon', c.oid, 'select')
         or has_table_privilege('anon', c.oid, 'insert')
         or has_table_privilege('anon', c.oid, 'update')
         or has_table_privilege('anon', c.oid, 'delete')) $$,
  'anon n''a aucun droit sur les tables'
);

-- Un membre lit bien son propre profil.
select tests.creer_membre('droits@test.fr', 'benevole', 'Dora') as membre_id \gset
select tests.se_connecter(:'membre_id');
select results_eq(
  $$ select nom from public.profils where id = auth.uid() $$,
  $$ values ('Dora'::text) $$,
  'un membre lit son profil'
);
select tests.se_deconnecter();

select * from finish();
rollback;
