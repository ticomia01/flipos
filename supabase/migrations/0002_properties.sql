-- Imóvel: o objeto central que muda de fase (oportunidade → vendido).

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  kind text not null default 'apartamento' check (kind in ('apartamento', 'casa', 'lote', 'sala', 'loja', 'galpao', 'rural')),
  city text,
  uf text,
  address text,
  area numeric check (area is null or area >= 0),
  objective text not null default 'flip' check (objective in ('flip', 'comprar_morar', 'reformar_morar')),
  modality text not null default 'mercado' check (modality in ('mercado', 'venda_direta', 'leilao_extra', 'leilao_judicial')),
  phase text not null default 'oportunidade' check (phase in ('oportunidade', 'analise', 'negociacao', 'comprado', 'obra', 'venda', 'vendido', 'descartado')),
  data jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index properties_org_idx on public.properties (org_id, phase);

create table public.property_members (
  property_id uuid not null references public.properties (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('convidado_leitura', 'convidado_edicao')),
  created_at timestamptz not null default now(),
  primary key (property_id, user_id)
);

create function public.property_guest_role(p_prop uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from property_members where property_id = p_prop and user_id = auth.uid();
$$;

create function public.can_see_property(p_prop uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from properties p where p.id = p_prop and is_org_member(p.org_id))
      or exists (select 1 from property_members m where m.property_id = p_prop and m.user_id = auth.uid());
$$;

create function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger properties_touch before update on public.properties for each row execute function public.touch_updated_at();

alter table public.properties enable row level security;
alter table public.property_members enable row level security;

-- Quem edita: papéis de obra/gestão da conta, ou convidado com edição naquele imóvel.
create policy properties_select on public.properties for select to authenticated
  using (public.is_org_member(org_id) or public.property_guest_role(id) is not null);
create policy properties_insert on public.properties for insert to authenticated
  with check (public.org_role(org_id) in ('dono', 'admin', 'gestor', 'comprador', 'financeiro'));
create policy properties_update on public.properties for update to authenticated
  using (public.org_role(org_id) in ('dono', 'admin', 'gestor', 'comprador', 'financeiro') or public.property_guest_role(id) = 'convidado_edicao')
  with check (public.org_role(org_id) in ('dono', 'admin', 'gestor', 'comprador', 'financeiro') or public.property_guest_role(id) = 'convidado_edicao');
create policy properties_delete on public.properties for delete to authenticated
  using (public.org_role(org_id) in ('dono', 'admin'));

create policy pmembers_select on public.property_members for select to authenticated
  using (user_id = auth.uid() or exists (select 1 from properties p where p.id = property_id and public.is_org_member(p.org_id)));
create policy pmembers_write on public.property_members for all to authenticated
  using (exists (select 1 from properties p where p.id = property_id and public.org_role(p.org_id) in ('dono', 'admin')))
  with check (exists (select 1 from properties p where p.id = property_id and public.org_role(p.org_id) in ('dono', 'admin')));

grant select, insert, update, delete on public.properties, public.property_members to authenticated;
-- org_id não muda depois de criado (mover imóvel entre contas não é permitido pelo navegador).
revoke update on public.properties from authenticated;
grant update (name, kind, city, uf, address, area, objective, modality, phase, data) on public.properties to authenticated;
grant execute on function public.can_see_property(uuid), public.property_guest_role(uuid) to authenticated;
