begin;
select plan(3);

select tests.creer_membre('bureau6@test.fr', 'bureau', 'Alice') as bureau_id \gset
select tests.creer_membre('benevole6@test.fr', 'benevole', 'Bruno') as benevole_id \gset
insert into public.evenements (nom) values ('Bilan test') returning id as ev \gset

-- Un bénévole ne peut pas saisir les chiffres de fin de soirée.
select tests.se_connecter(:'benevole_id');
update public.evenements set enveloppes_vendues = 999, loto_hors_app_cents = 1 where id = :'ev';
select tests.se_deconnecter();
select results_eq(
  format('select enveloppes_vendues, loto_hors_app_cents from public.evenements where id = %L', :'ev'),
  $$ values (null::int, null::int) $$,
  'un bénévole ne modifie pas les chiffres du bilan'
);

select tests.se_connecter(:'bureau_id');
update public.evenements set enveloppes_vendues = 120, loto_hors_app_cents = 45000 where id = :'ev';
select tests.se_deconnecter();
select results_eq(
  format('select enveloppes_vendues, loto_hors_app_cents from public.evenements where id = %L', :'ev'),
  $$ values (120, 45000) $$,
  'le bureau saisit enveloppes vendues et loto hors app'
);

select throws_ok(
  format('update public.evenements set loto_hors_app_cents = -1 where id = %L', :'ev'),
  '23514', null, 'un montant négatif est refusé'
);

select * from finish();
rollback;
