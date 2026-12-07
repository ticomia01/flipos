-- Limites do plano. Grátis: 1 usuário e 1 imóvel ATIVO. Vendido e descartado não contam.

create view public.entitlements with (security_invoker = true) as
  select o.id as org_id,
         o.plan,
         case when o.plan = 'free' then 1 end as max_users,
         case when o.plan = 'free' then 1 end as max_active_properties
  from public.orgs o;

grant select on public.entitlements to authenticated;

create function public.is_active_phase(p_phase text) returns boolean language sql immutable as $$
  select p_phase not in ('vendido', 'descartado');
$$;

create function public.enforce_active_property_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_max int;
  v_count int;
begin
  if not is_active_phase(new.phase) then
    return new;
  end if;
  if tg_op = 'UPDATE' and is_active_phase(old.phase) then
    return new;
  end if;
  select case when plan = 'free' then 1 end into v_max from orgs where id = new.org_id;
  if v_max is null then
    return new;
  end if;
  -- trava a conta para dois inserts simultâneos não passarem juntos
  perform 1 from orgs where id = new.org_id for update;
  select count(*) into v_count from properties
   where org_id = new.org_id and is_active_phase(phase) and id <> new.id;
  if v_count >= v_max then
    raise exception 'LIMITE_PLANO: o plano grátis permite 1 imóvel ativo' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger properties_limit before insert or update of phase on public.properties
  for each row execute function public.enforce_active_property_limit();

create function public.enforce_member_limit() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_max int;
  v_count int;
begin
  select case when plan = 'free' then 1 end into v_max from orgs where id = new.org_id;
  if v_max is null then
    return new;
  end if;
  perform 1 from orgs where id = new.org_id for update;
  select count(*) into v_count from org_members where org_id = new.org_id;
  if v_count >= v_max then
    raise exception 'LIMITE_PLANO: o plano grátis permite 1 usuário' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger org_members_limit before insert on public.org_members
  for each row execute function public.enforce_member_limit();
