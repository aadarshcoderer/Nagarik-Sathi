create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text,
  email text,
  username text unique,
  role text not null default 'citizen' check (role in ('citizen','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  complaint_code text unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  image_url text,
  category text not null check (category in ('Road Damage','Water Leakage','Electricity','Garbage','Other')),
  severity text not null check (severity in ('Low','Medium','High')),
  ai_confidence numeric,
  description text,
  suggested_complaint text,
  latitude double precision,
  longitude double precision,
  location_text text,
  status text not null default 'Pending' check (status in ('Pending','Assigned','In Progress','Resolved')),
  department text default 'Unassigned',
  resolution_note text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id,name,email,username,role)
  values (new.id, coalesce(new.raw_user_meta_data->>'name','Citizen'), new.email, nullif(new.raw_user_meta_data->>'username',''), 'citizen')
  on conflict (id) do update set name=excluded.name,email=excluded.email;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.generate_complaint_code()
returns trigger language plpgsql as $$
declare next_num integer;
begin
  if new.complaint_code is null or new.complaint_code='' then
    select coalesce(max((regexp_match(complaint_code, '(\\d+)$'))[1]::integer),47)+1 into next_num
    from public.complaints;
    new.complaint_code := 'GS-' || to_char(extract(year from now())::integer,'FM0000') || '-' || lpad(next_num::text,4,'0');
  end if;
  new.updated_at := now();
  return new;
end; $$;

drop trigger if exists complaints_code_trigger on public.complaints;
create trigger complaints_code_trigger before insert on public.complaints
for each row execute procedure public.generate_complaint_code();

alter table public.profiles enable row level security;
alter table public.complaints enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'); $$;

create or replace function public.prevent_profile_role_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  -- Allow trusted SQL Editor/service-role maintenance where there is no user JWT.
  -- Authenticated users still cannot promote themselves.
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an administrator can change profile roles';
  end if;
  return new;
end; $$;

drop trigger if exists prevent_profile_role_change on public.profiles;
create trigger prevent_profile_role_change before update on public.profiles
for each row execute procedure public.prevent_profile_role_change();

drop policy if exists "users read own profile" on public.profiles;
drop policy if exists "users insert own profile" on public.profiles;
drop policy if exists "users update own profile" on public.profiles;
drop policy if exists "admins read profiles" on public.profiles;
create policy "users read own profile" on public.profiles for select using (auth.uid()=id);
create policy "users insert own profile" on public.profiles for insert with check (auth.uid()=id);
create policy "users update own profile" on public.profiles for update using (auth.uid()=id);
create policy "admins read profiles" on public.profiles for select using (public.is_admin());

drop policy if exists "users insert own complaints" on public.complaints;
drop policy if exists "users read own complaints" on public.complaints;
drop policy if exists "admins manage complaints" on public.complaints;
create policy "users insert own complaints" on public.complaints for insert with check (auth.uid()=user_id);
create policy "users read own complaints" on public.complaints for select using (auth.uid()=user_id);
create policy "admins manage complaints" on public.complaints for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets(id,name,public) values ('complaint-images','complaint-images',true)
on conflict (id) do update set public=true;

drop policy if exists "authenticated upload complaint images" on storage.objects;
drop policy if exists "public read complaint images" on storage.objects;
drop policy if exists "owner or admin delete complaint images" on storage.objects;
create policy "authenticated upload complaint images" on storage.objects for insert to authenticated
with check (bucket_id='complaint-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "public read complaint images" on storage.objects for select to public using (bucket_id='complaint-images');
create policy "owner or admin delete complaint images" on storage.objects for delete to authenticated
using (bucket_id='complaint-images' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_admin()));
