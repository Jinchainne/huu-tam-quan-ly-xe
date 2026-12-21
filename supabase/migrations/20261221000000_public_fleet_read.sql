create or replace function public.get_public_vehicles()
returns table (
  plate text,
  name text,
  vehicle_type text,
  status public.vehicle_status,
  odometer_km integer,
  driver_name text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    v.plate,
    v.name,
    v.vehicle_type,
    v.status,
    v.odometer_km,
    p.full_name as driver_name
  from public.vehicles v
  left join public.vehicle_assignments a
    on a.vehicle_id = v.id and a.ended_at is null
  left join public.profiles p
    on p.id = a.driver_id and p.role = 'driver'
  order by v.plate;
$$;

create or replace function public.get_public_assignments()
returns table (
  plate text,
  driver_name text,
  started_at timestamptz,
  ended_at timestamptz,
  note text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    v.plate,
    p.full_name as driver_name,
    a.started_at,
    a.ended_at,
    a.note
  from public.vehicle_assignments a
  join public.vehicles v on v.id = a.vehicle_id
  join public.profiles p on p.id = a.driver_id
  order by a.started_at desc;
$$;

create or replace function public.get_public_expenses()
returns table (
  plate text,
  created_by_name text,
  category public.expense_category,
  expense_date date,
  amount_vnd bigint,
  odometer_km integer,
  description text,
  due_date date
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    v.plate,
    p.full_name as created_by_name,
    e.category,
    e.expense_date,
    e.amount_vnd,
    e.odometer_km,
    e.description,
    e.due_date
  from public.vehicle_expenses e
  join public.vehicles v on v.id = e.vehicle_id
  join public.profiles p on p.id = e.created_by
  order by e.expense_date desc, e.created_at desc;
$$;

revoke all on function public.get_public_vehicles() from public, anon, authenticated;
revoke all on function public.get_public_assignments() from public, anon, authenticated;
revoke all on function public.get_public_expenses() from public, anon, authenticated;
grant execute on function public.get_public_vehicles() to anon, authenticated;
grant execute on function public.get_public_assignments() to anon, authenticated;
grant execute on function public.get_public_expenses() to anon, authenticated;
grant usage on schema public to anon;

notify pgrst, 'reload schema';
