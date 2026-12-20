create extension if not exists pgcrypto;

create type public.app_role as enum ('manager', 'driver');
create type public.vehicle_status as enum ('unknown', 'active', 'maintenance', 'inactive');
create type public.expense_category as enum (
  'fuel',
  'charge',
  'battery_rental',
  'maintenance',
  'parts',
  'insurance',
  'inspection',
  'road_fee',
  'other'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9._-]{3,40}$'),
  full_name text not null check (length(trim(full_name)) between 1 and 100),
  role public.app_role not null default 'driver',
  is_active boolean not null default false,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  plate text not null unique check (plate = upper(plate) and length(plate) between 4 and 20),
  name text,
  vehicle_type text,
  status public.vehicle_status not null default 'unknown',
  odometer_km integer check (odometer_km is null or odometer_km >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.vehicle_assignments (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  driver_id uuid not null references public.profiles(id) on delete restrict,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  note text,
  check (ended_at is null or ended_at >= started_at)
);

create unique index vehicle_assignments_one_current_per_vehicle
  on public.vehicle_assignments(vehicle_id)
  where ended_at is null;
create index vehicle_assignments_driver_history
  on public.vehicle_assignments(driver_id, started_at desc);

create table public.vehicle_expenses (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  created_by uuid not null references public.profiles(id) on delete restrict,
  category public.expense_category not null,
  expense_date date not null,
  amount_vnd bigint not null check (amount_vnd >= 0),
  odometer_km integer check (odometer_km is null or odometer_km >= 0),
  description text not null default '' check (length(description) <= 1000),
  due_date date,
  created_at timestamptz not null default now()
);
create index vehicle_expenses_vehicle_date on public.vehicle_expenses(vehicle_id, expense_date desc);
create index vehicle_expenses_creator_date on public.vehicle_expenses(created_by, expense_date desc);
create index vehicle_expenses_due_date on public.vehicle_expenses(due_date) where due_date is not null;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger vehicles_set_updated_at
before update on public.vehicles
for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(
    nullif(new.raw_user_meta_data ->> 'username', ''),
    split_part(new.email, '@', 1)
  ));

  insert into public.profiles (id, username, full_name, role, is_active, must_change_password)
  values (
    new.id,
    requested_username,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), requested_username),
    'driver',
    false,
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.create_profile_for_new_auth_user();

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'manager'
      and p.is_active
  );
$$;

create or replace function public.assign_vehicle(p_vehicle_id uuid, p_driver_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_assignment_id uuid;
begin
  if not public.is_manager() then
    raise exception 'Chỉ quản lý mới được phân công xe.';
  end if;

  perform 1 from public.vehicles where id = p_vehicle_id for update;
  if not found then
    raise exception 'Không tìm thấy xe.';
  end if;

  if p_driver_id is not null and not exists (
    select 1 from public.profiles
    where id = p_driver_id and role = 'driver' and is_active
  ) then
    raise exception 'Tài khoản tài xế không hoạt động.';
  end if;

  update public.vehicle_assignments
  set ended_at = now()
  where vehicle_id = p_vehicle_id and ended_at is null;

  if p_driver_id is null then
    return null;
  end if;

  insert into public.vehicle_assignments (vehicle_id, driver_id, assigned_by)
  values (p_vehicle_id, p_driver_id, auth.uid())
  returning id into new_assignment_id;

  return new_assignment_id;
end;
$$;

create or replace function public.mark_password_changed()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
  set must_change_password = false
  where id = auth.uid() and is_active;
end;
$$;

revoke all on function public.is_manager() from public;
revoke all on function public.assign_vehicle(uuid, uuid) from public;
revoke all on function public.mark_password_changed() from public;
grant execute on function public.is_manager() to authenticated;
grant execute on function public.assign_vehicle(uuid, uuid) to authenticated;
grant execute on function public.mark_password_changed() to authenticated;

alter table public.profiles enable row level security;
alter table public.vehicles enable row level security;
alter table public.vehicle_assignments enable row level security;
alter table public.vehicle_expenses enable row level security;

create policy "Profiles are visible to managers and their owner"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_manager());

create policy "Managers can read every vehicle and drivers read assigned history"
on public.vehicles for select to authenticated
using (
  public.is_manager()
  or exists (
    select 1 from public.vehicle_assignments a
    where a.vehicle_id = vehicles.id and a.driver_id = auth.uid()
  )
);
create policy "Managers create vehicles"
on public.vehicles for insert to authenticated
with check (public.is_manager());
create policy "Managers update vehicles"
on public.vehicles for update to authenticated
using (public.is_manager()) with check (public.is_manager());
create policy "Managers delete vehicles without history"
on public.vehicles for delete to authenticated
using (public.is_manager());

create policy "Managers and assigned drivers read assignment history"
on public.vehicle_assignments for select to authenticated
using (public.is_manager() or driver_id = auth.uid());
create policy "Managers create assignments"
on public.vehicle_assignments for insert to authenticated
with check (public.is_manager());
create policy "Managers update assignments"
on public.vehicle_assignments for update to authenticated
using (public.is_manager()) with check (public.is_manager());
create policy "Managers delete assignments"
on public.vehicle_assignments for delete to authenticated
using (public.is_manager());

create policy "Managers and creators read expenses"
on public.vehicle_expenses for select to authenticated
using (public.is_manager() or created_by = auth.uid());
create policy "Managers or assigned drivers create expenses"
on public.vehicle_expenses for insert to authenticated
with check (
  public.is_manager()
  or (
    created_by = auth.uid()
    and exists (
      select 1 from public.vehicle_assignments a
      where a.vehicle_id = vehicle_expenses.vehicle_id
        and a.driver_id = auth.uid()
        and a.ended_at is null
    )
  )
);
create policy "Managers or active assignment owners update expenses"
on public.vehicle_expenses for update to authenticated
using (
  public.is_manager()
  or (
    created_by = auth.uid()
    and exists (
      select 1 from public.vehicle_assignments a
      where a.vehicle_id = vehicle_expenses.vehicle_id
        and a.driver_id = auth.uid()
        and a.ended_at is null
    )
  )
)
with check (
  public.is_manager()
  or (
    created_by = auth.uid()
    and exists (
      select 1 from public.vehicle_assignments a
      where a.vehicle_id = vehicle_expenses.vehicle_id
        and a.driver_id = auth.uid()
        and a.ended_at is null
    )
  )
);
create policy "Managers or active assignment owners delete expenses"
on public.vehicle_expenses for delete to authenticated
using (
  public.is_manager()
  or (
    created_by = auth.uid()
    and exists (
      select 1 from public.vehicle_assignments a
      where a.vehicle_id = vehicle_expenses.vehicle_id
        and a.driver_id = auth.uid()
        and a.ended_at is null
    )
  )
);

grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
grant select, insert, update, delete on public.vehicle_assignments to authenticated;
grant select, insert, update, delete on public.vehicle_expenses to authenticated;

insert into public.vehicles (plate)
values ('77H25497'), ('81H08417'), ('81H07551'), ('81H05349'), ('50H05138')
on conflict (plate) do nothing;
