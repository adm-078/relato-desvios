-- Relato de Desvios (Fagundes) – banco de dados
-- Rodar inteiro no Supabase: SQL Editor > New query > colar > Run.
-- Pode rodar mais de uma vez sem erro.

-- ---------- Tabelas ----------
create table if not exists public.obras (
  id        bigint generated always as identity primary key,
  nome      text not null,
  codigo    text not null unique check (length(codigo) between 6 and 40),
  ativo     boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists public.config (
  chave text primary key,
  valor jsonb not null default '{}'::jsonb
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table if not exists public.relatos (
  id              uuid primary key,
  num             bigint generated always as identity unique,
  obra_id         bigint references public.obras(id),
  chave_hash      text not null,
  -- frente (colaborador)
  tipo            text not null check (tipo in ('quase_acidente','condicao_insegura','comportamento_inseguro')),
  local           text check (length(local) <= 300),
  data            date,
  hora            text check (length(hora) <= 10),
  descricao       text not null check (length(descricao) between 1 and 5000),
  medidas_tomadas text check (length(medidas_tomadas) <= 5000),
  sugestoes       text check (length(sugestoes) <= 5000),
  relator         text check (length(relator) <= 200),
  area            text check (length(area) <= 200),
  foto            text check (length(foto) <= 900000),
  -- verso (administrador)
  medidas_prev    text,
  responsavel     text,
  prazo           date,
  assinatura      text,
  data_verso      date,
  situacao        text not null default 'aberto' check (situacao in ('aberto','em_tratamento','concluido')),
  concluido_em    timestamptz,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
-- foto e assinatura só podem ser imagem (evita texto malicioso no lugar da foto)
alter table public.relatos drop constraint if exists relatos_foto_img;
alter table public.relatos add constraint relatos_foto_img
  check (foto is null or foto ~ '^data:image/(jpeg|png);base64,[A-Za-z0-9+/=]+$');
alter table public.relatos drop constraint if exists relatos_assinatura_img;
alter table public.relatos add constraint relatos_assinatura_img
  check (assinatura is null or assinatura ~ '^data:image/(jpeg|png);base64,[A-Za-z0-9+/=]+$');
create index if not exists relatos_obra_idx on public.relatos(obra_id);
create index if not exists relatos_criado_idx on public.relatos(criado_em desc);

-- ---------- Quem é administrador ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- ---------- Regras (RLS) ----------
alter table public.obras   enable row level security;
alter table public.config  enable row level security;
alter table public.admins  enable row level security;
alter table public.relatos enable row level security;

-- funciona com "Grant API access to new tables automatically" marcado ou desmarcado
grant usage on schema public to anon, authenticated;
revoke all on public.obras, public.config, public.admins, public.relatos from anon, authenticated, public;
grant select, insert, update, delete on public.obras, public.config, public.relatos to authenticated;
grant select on public.admins to authenticated;
grant usage on all sequences in schema public to authenticated;

drop policy if exists obras_admin   on public.obras;
drop policy if exists config_admin  on public.config;
drop policy if exists relatos_admin on public.relatos;
drop policy if exists admins_ler    on public.admins;
create policy obras_admin   on public.obras   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy config_admin  on public.config  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy relatos_admin on public.relatos for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admins_ler    on public.admins  for select to authenticated using (user_id = auth.uid());

-- ---------- Funções do colaborador (sem login) ----------
create or replace function public.obra_do_codigo(p_codigo text) returns jsonb
language sql stable security definer set search_path = public as
$$
  select jsonb_build_object(
           'nome', o.nome,
           'areas', coalesce((select valor from public.config where chave = 'areas'), '[]'::jsonb))
  from public.obras o
  where o.codigo = p_codigo and o.ativo
$$;

create or replace function public.enviar_relato(p_codigo text, p_id uuid, p_chave text, p_dados jsonb)
returns jsonb
language plpgsql security definer set search_path = public as
$$
declare
  v_obra public.obras;
  v_num  bigint;
begin
  select * into v_obra from public.obras where codigo = p_codigo and ativo;
  if not found then
    raise exception 'codigo_invalido' using errcode = 'P0001';
  end if;
  if p_chave is null or length(p_chave) < 4 or length(p_chave) > 200 then
    raise exception 'dados_invalidos' using errcode = 'P0001';
  end if;

  -- reenvio do mesmo relato (rede caiu depois de gravar): devolve o que já existe
  select num into v_num from public.relatos where id = p_id;
  if found then
    return jsonb_build_object('id', p_id, 'num', v_num, 'obra', v_obra.nome);
  end if;

  begin
    -- "medidas tomadas para solução" é preenchido pelo administrador, não pelo colaborador
    insert into public.relatos (id, obra_id, chave_hash, tipo, local, data, hora, descricao,
                                sugestoes, relator, area, foto)
    values (p_id, v_obra.id, encode(sha256(convert_to(p_chave, 'UTF8')), 'hex'),
            p_dados->>'tipo', p_dados->>'local', nullif(p_dados->>'data','')::date,
            p_dados->>'hora', p_dados->>'descricao',
            p_dados->>'sugestoes', p_dados->>'relator', p_dados->>'area', p_dados->>'foto')
    returning num into v_num;
  exception
    when check_violation or not_null_violation or invalid_datetime_format
         or datetime_field_overflow or invalid_text_representation then
      raise exception 'dados_invalidos' using errcode = 'P0001';
  end;
  return jsonb_build_object('id', p_id, 'num', v_num, 'obra', v_obra.nome);
end
$$;

create or replace function public.meus_relatos(p_itens jsonb)
returns table (id uuid, num bigint, situacao text, prazo date)
language sql stable security definer set search_path = public as
$$
  select r.id, r.num, r.situacao, r.prazo
  from (select * from jsonb_array_elements(coalesce(p_itens, '[]'::jsonb)) limit 300) i(e)
  join public.relatos r
    on r.id = (i.e->>'id')::uuid
   and r.chave_hash = encode(sha256(convert_to(coalesce(i.e->>'chave',''), 'UTF8')), 'hex')
$$;

revoke all on function public.obra_do_codigo(text), public.enviar_relato(text, uuid, text, jsonb),
                public.meus_relatos(jsonb), public.is_admin() from public;
grant execute on function public.obra_do_codigo(text), public.enviar_relato(text, uuid, text, jsonb),
                public.meus_relatos(jsonb), public.is_admin() to anon, authenticated;

-- ---------- Depois de criar o seu usuário em Authentication > Users ----------
-- Troque o e-mail e rode esta linha para virar administrador:
-- insert into public.admins(user_id) select id from auth.users where email = 'SEU_EMAIL' on conflict do nothing;
