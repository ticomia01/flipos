-- Contas (orgs), membros e convites. Toda tabela de dados tem org_id e RLS.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  plan text not null default 'free' check (plan in ('free', 'pro')),
  params jsonb not null default '{}'::jsonb,
  modules jsonb not null default '{"calculadora": true}'::jsonb,
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now()
);

create table public.org_members (
  org_id uuid not null references public.orgs (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('dono', 'admin', 'gestor', 'comprador', 'financeiro', 'socio', 'contador', 'empreiteiro')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index org_members_user_idx on public.org_members (user_id);

create table public.org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'gestor', 'comprador', 'financeiro', 'socio', 'contador', 'empreiteiro')),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create index org_invites_email_idx on public.org_invites (lower(email));

-- Funções de acesso (security definer para não entrar em recursão de RLS).
create function public.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from org_members where org_id = p_org and user_id = auth.uid());
$$;

create function public.org_role(p_org uuid) returns text
language sql stable security definer set search_path = public as $$
  select role from org_members where org_id = p_org and user_id = auth.uid();
$$;

-- Cria a conta e coloca quem chamou como dono.
create function public.create_org(p_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
begin
  if auth.uid() is null then
    raise exception 'NAO_AUTENTICADO' using errcode = '42501';
  end if;
  insert into orgs (name, created_by) values (trim(p_name), auth.uid()) returning id into v_org;
  insert into org_members (org_id, user_id, role) values (v_org, auth.uid(), 'dono');
  return v_org;
end;
$$;

-- Perfil criado junto com o usuário do Supabase Auth.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.orgs enable row level security;
alter table public.org_members enable row level security;
alter table public.org_invites enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or exists (
    select 1 from org_members a join org_members b on a.org_id = b.org_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy orgs_select on public.orgs for select to authenticated using (public.is_org_member(id));
create policy orgs_update on public.orgs for update to authenticated
  using (public.org_role(id) in ('dono', 'admin')) with check (public.org_role(id) in ('dono', 'admin'));
create policy orgs_delete on public.orgs for delete to authenticated using (public.org_role(id) = 'dono');

create policy members_select on public.org_members for select to authenticated using (public.is_org_member(org_id));
create policy members_write on public.org_members for all to authenticated
  using (public.org_role(org_id) in ('dono', 'admin')) with check (public.org_role(org_id) in ('dono', 'admin'));

create policy invites_admin on public.org_invites for all to authenticated
  using (public.org_role(org_id) in ('dono', 'admin')) with check (public.org_role(org_id) in ('dono', 'admin'));

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.org_members, public.org_invites to authenticated;
-- O plano só muda pelo servidor (cobrança), nunca pelo navegador: sem update em orgs.plan.
revoke all on public.orgs from anon, authenticated;
grant select, delete on public.orgs to authenticated;
grant update (name, params, modules) on public.orgs to authenticated;
grant execute on function public.create_org(text), public.is_org_member(uuid), public.org_role(uuid) to authenticated;
