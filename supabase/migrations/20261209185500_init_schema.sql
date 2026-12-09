-- Почетна шема: departments, profiles, use_cases.
--
-- Поделба на одговорностите:
--   * RLS одлучува КОИ РЕДОВИ може да ги гледа/вметне/менува/брише корисникот.
--   * Тригерите (BEFORE INSERT OR UPDATE, SECURITY INVOKER) одлучуваат КОИ КОЛОНИ
--     може да се променат, со споредба на OLD и NEW. Ако правилото е прекршено,
--     фрлаат исклучок и целата промена се откажува, па работи и кога се
--     заобиколува frontend-от.
--   * private.is_manager() е SECURITY DEFINER за политиките на profiles да не
--     влезат во рекурзија.

-- =========================================================================
-- Табели
-- =========================================================================

create table public.departments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text not null,
  email          text,
  role           text not null default 'employee' check (role in ('employee', 'manager')),
  department_id  uuid references public.departments (id),
  created_at     timestamptz not null default now()
);

create table public.use_cases (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title                 text not null,
  problem               text not null check (length(btrim(problem)) > 0),
  ai_tool               text not null check (ai_tool in ('ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other')),
  hours_saved_per_week  numeric not null default 0 check (hours_saved_per_week >= 0),
  status                text not null default 'Idea' check (status in ('Idea', 'Testing', 'In use', 'Rejected')),
  manager_comment       text,
  department_id         uuid references public.departments (id),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create index profiles_department_id_idx  on public.profiles (department_id);
create index use_cases_user_id_idx       on public.use_cases (user_id);
create index use_cases_department_id_idx on public.use_cases (department_id);

-- =========================================================================
-- Помошна функција за улога
-- =========================================================================

create schema if not exists private;
grant usage on schema private to authenticated;

create function private.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

revoke all on function private.is_manager() from public, anon;
grant execute on function private.is_manager() to authenticated;

-- =========================================================================
-- Профил при регистрација: улогата е секогаш 'employee'
-- =========================================================================

create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), new.email, ''),
    new.email,
    'employee'
  );
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- =========================================================================
-- Тригер: заштита на profiles (role, id, email)
-- =========================================================================

create function public.profiles_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- auth.uid() IS NULL = Dashboard/SQL editor (нема JWT на корисник)
  if auth.uid() is not null then
    if new.role is distinct from old.role then
      raise exception 'Улогата не може да се менува од апликацијата.' using errcode = '42501';
    end if;
    if new.id is distinct from old.id or new.email is distinct from old.email then
      raise exception 'Полињата id и email не можат да се менуваат.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.profiles_guard() from public, anon;

create trigger profiles_guard
  before update on public.profiles
  for each row execute function public.profiles_guard();

-- =========================================================================
-- Тригер: заштита на use_cases (status, manager_comment, туѓи записи, непроменливи колони)
-- =========================================================================

create function public.use_cases_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    -- Важи за сите (вработени и менаџери): нов запис е секогаш Idea без коментар.
    if new.status <> 'Idea' or new.manager_comment is not null then
      raise exception 'Нов запис мора да има status = Idea и manager_comment = NULL.' using errcode = '42501';
    end if;
    return new;
  end if;

  -- UPDATE: status и manager_comment ги менува само менаџер (и на свој запис).
  if not private.is_manager()
     and (new.status is distinct from old.status
          or new.manager_comment is distinct from old.manager_comment) then
    raise exception 'Само менаџер може да менува status и manager_comment.' using errcode = '42501';
  end if;

  if auth.uid() is not null then
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id
       or new.created_at is distinct from old.created_at then
      raise exception 'Полињата id, user_id и created_at не можат да се менуваат.' using errcode = '42501';
    end if;

    -- Туѓ запис: дозволени се само status и manager_comment.
    if old.user_id is distinct from auth.uid()
       and (new.title is distinct from old.title
            or new.problem is distinct from old.problem
            or new.ai_tool is distinct from old.ai_tool
            or new.hours_saved_per_week is distinct from old.hours_saved_per_week
            or new.department_id is distinct from old.department_id) then
      raise exception 'На туѓ запис може да се менуваат само status и manager_comment.' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.use_cases_guard() from public, anon;

create trigger use_cases_guard
  before insert or update on public.use_cases
  for each row execute function public.use_cases_guard();

-- =========================================================================
-- Тригер: updated_at (независно од тоа што го праќа клиентот)
-- =========================================================================

create function public.use_cases_set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.use_cases_set_updated_at() from public, anon;

create trigger use_cases_set_updated_at
  before update on public.use_cases
  for each row execute function public.use_cases_set_updated_at();

-- =========================================================================
-- Привилегии
-- =========================================================================

revoke all on table public.departments, public.profiles, public.use_cases from anon, authenticated;

grant select                         on public.departments to authenticated;
grant select, update                 on public.profiles    to authenticated;
grant select, insert, update, delete on public.use_cases   to authenticated;

-- =========================================================================
-- RLS (default-deny: без политика = без пристап)
-- =========================================================================

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- departments: читање за сите најавени; без запишување од клиент
create policy departments_select on public.departments
  for select to authenticated
  using (true);

-- profiles: свој ред; менаџерот ги гледа сите; без INSERT/DELETE
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_manager()));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- use_cases
create policy use_cases_select on public.use_cases
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_manager()));

create policy use_cases_insert_own on public.use_cases
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Менаџерот може да менува и туѓи записи; колоните ги ограничува тригерот.
create policy use_cases_update on public.use_cases
  for update to authenticated
  using (user_id = (select auth.uid()) or (select private.is_manager()))
  with check (user_id = (select auth.uid()) or (select private.is_manager()));

-- Бришење само на свои записи (и за менаџер)
create policy use_cases_delete_own on public.use_cases
  for delete to authenticated
  using (user_id = (select auth.uid()));
