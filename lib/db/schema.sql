-- ═══════════════════════════════════════════════════════════════
-- Print3D Hub — Schema Supabase
-- Execute no SQL Editor do Supabase
-- ═══════════════════════════════════════════════════════════════

-- Extensões necessárias
create extension if not exists "uuid-ossp";

-- ─── USERS / LOJAS ────────────────────────────────────────────────────────────
create table if not exists user_stores (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  nome text not null,
  canais_ativos text[] default '{}',
  ml_access_token text,
  ml_user_id text,
  shopee_access_token text,
  shopee_shop_id text,
  instagram_access_token text,
  instagram_account_id text,
  tiktok_access_token text,
  whatsapp_number text,
  owner_whatsapp text,
  criado_em timestamptz default now(),
  atualizado_em timestamptz default now()
);

alter table user_stores enable row level security;
create policy "Usuário vê apenas sua loja" on user_stores for all using (auth.uid() = user_id);

-- ─── PEDIDOS ──────────────────────────────────────────────────────────────────
create table if not exists orders (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid references user_stores(id) on delete cascade,
  canal text not null check (canal in ('mercadolivre', 'shopee', 'tiktokshop', 'instagram')),
  canal_order_id text not null,
  produto_nome text not null,
  produto_variacao text,
  quantidade integer not null default 1,
  valor_total numeric(10,2) not null default 0,
  status text not null default 'novo' check (status in ('novo','aguardando_producao','imprimindo','pronto','enviado','entregue','cancelado')),
  prazo_envio timestamptz,
  endereco_cidade text,
  endereco_uf text,
  comprador_nome text,
  notas text,
  tempo_impressao_estimado_min integer,
  criado_em timestamptz default now(),
  atualizado_em timestamptz default now(),
  unique(canal, canal_order_id)
);

alter table orders enable row level security;
create policy "Usuário vê apenas pedidos da sua loja" on orders for all
  using (store_id in (select id from user_stores where user_id = auth.uid()));

-- Índices para performance
create index if not exists orders_status_idx on orders(status);
create index if not exists orders_prazo_envio_idx on orders(prazo_envio);
create index if not exists orders_store_id_idx on orders(store_id);

-- ─── FILAMENTO (ESTOQUE) ─────────────────────────────────────────────────────
create table if not exists filament_stock (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid references user_stores(id) on delete cascade,
  material text not null check (material in ('PLA','PETG','TPU','ASA','RESIN','other')),
  cor text not null,
  cor_hex text default '#888888',
  peso_gramas numeric(8,1) not null default 0,
  peso_minimo_alerta numeric(8,1) default 300,
  marca text,
  custo_por_kg numeric(10,2),
  criado_em timestamptz default now(),
  atualizado_em timestamptz default now()
);

alter table filament_stock enable row level security;
create policy "Usuário vê apenas seu estoque" on filament_stock for all
  using (store_id in (select id from user_stores where user_id = auth.uid()));

-- ─── CAMPANHAS ────────────────────────────────────────────────────────────────
create table if not exists campaigns (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid references user_stores(id) on delete cascade,
  produto_nome text not null,
  imagem_original_url text,
  lens_briefing jsonb,
  pixel_output jsonb,
  copy_output jsonb,
  status text not null default 'gerando' check (status in ('gerando','aguardando_aprovacao','aprovado','agendado','publicado')),
  canais_publicados text[] default '{}',
  criado_em timestamptz default now(),
  publicado_em timestamptz
);

alter table campaigns enable row level security;
create policy "Usuário vê apenas suas campanhas" on campaigns for all
  using (store_id in (select id from user_stores where user_id = auth.uid()));

-- ─── PESQUISAS DE PRODUTO (SCOUT) ─────────────────────────────────────────────
create table if not exists product_research (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid references user_stores(id) on delete cascade,
  input_categoria text,
  input_nicho text,
  resultado jsonb not null,
  resumo text,
  criado_em timestamptz default now()
);

alter table product_research enable row level security;
create policy "Usuário vê apenas suas pesquisas" on product_research for all
  using (store_id in (select id from user_stores where user_id = auth.uid()));

-- ─── ALERTAS ──────────────────────────────────────────────────────────────────
create table if not exists alerts (
  id uuid primary key default uuid_generate_v4(),
  store_id uuid references user_stores(id) on delete cascade,
  tipo text not null,
  urgencia text not null check (urgencia in ('critico','urgente','info')),
  mensagem text not null,
  order_id uuid references orders(id),
  lido boolean default false,
  criado_em timestamptz default now()
);

alter table alerts enable row level security;
create policy "Usuário vê apenas seus alertas" on alerts for all
  using (store_id in (select id from user_stores where user_id = auth.uid()));

-- ─── FUNÇÃO: atualiza updated_at automaticamente ──────────────────────────────
create or replace function update_updated_at_column()
returns trigger as $$
begin new.atualizado_em = now(); return new; end;
$$ language plpgsql;

create trigger update_orders_updated_at before update on orders for each row execute function update_updated_at_column();
create trigger update_filament_updated_at before update on filament_stock for each row execute function update_updated_at_column();
create trigger update_store_updated_at before update on user_stores for each row execute function update_updated_at_column();

-- ─── REALTIME: habilitar para notificações em tempo real ─────────────────────
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table alerts;
