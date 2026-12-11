-- Conferência: rode no SQL Editor. Deve mostrar tudo "OK".
select 'tabelas' as item,
       case when count(*) = 4 then 'OK' else 'FALTA rodar o 01_schema.sql' end as resultado
  from information_schema.tables where table_schema = 'public' and table_name in ('obras','relatos','config','admins')
union all
select 'funções do colaborador',
       case when count(*) = 3 then 'OK' else 'FALTA rodar o 01_schema.sql' end
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.proname in ('enviar_relato','meus_relatos','obra_do_codigo')
union all
select 'RLS ligado',
       case when bool_and(c.relrowsecurity) then 'OK' else 'PROBLEMA' end
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
 where n.nspname = 'public' and c.relname in ('obras','relatos','config','admins')
union all
select 'administradores: ' || coalesce(string_agg(u.email, ', '), 'nenhum'),
       case when count(*) >= 1 then 'OK' else 'FALTA rodar o SQL dos administradores' end
  from public.admins a join auth.users u on u.id = a.user_id;
