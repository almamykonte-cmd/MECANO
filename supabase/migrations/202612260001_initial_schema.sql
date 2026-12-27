create extension if not exists pgcrypto;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('garage', 'seller')),
  phone text not null,
  district text not null,
  city text not null default 'Dakar',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid references public.organizations(id) on delete cascade,
  role text not null check (role in ('garage', 'seller', 'admin')),
  display_name text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.seller_profiles (
  organization_id uuid primary key references public.organizations(id) on delete cascade,
  display_name text not null,
  makes text[] not null default '{}',
  origins text[] not null default '{}',
  categories text[] not null default '{}',
  zones text[] not null default '{}',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.part_requests (
  id uuid primary key default gen_random_uuid(),
  request_number bigint generated always as identity unique,
  garage_org_id uuid not null references public.organizations(id),
  vehicle_make text not null,
  vehicle_origin text,
  vehicle_model text not null,
  vehicle_year integer check (vehicle_year between 1950 and 2100),
  motorization text,
  part_name text not null,
  part_category text not null,
  part_reference text,
  condition_preference text not null default 'Ouvert',
  urgency text not null default 'Pas urgent',
  district text not null,
  contact_phone text not null,
  notes text,
  status text not null default 'routed' check (status in ('needs_info', 'needs_admin', 'routed', 'offers_received', 'selected', 'closed', 'cancelled')),
  outcome text check (outcome is null or outcome in ('found', 'no_result', 'price', 'delay', 'compatibility', 'cancelled', 'unknown')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.request_matches (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.part_requests(id) on delete cascade,
  seller_org_id uuid not null references public.organizations(id) on delete cascade,
  reason text not null,
  status text not null default 'sent' check (status in ('sent', 'viewed', 'searching', 'responded', 'declined', 'expired')),
  notification_state text not null default 'manual_pending' check (notification_state in ('manual_pending', 'sent', 'failed')),
  notification_sent_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  unique(request_id, seller_org_id)
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.part_requests(id) on delete cascade,
  seller_org_id uuid not null references public.organizations(id) on delete cascade,
  seller_name text not null,
  result text not null check (result in ('in_stock', 'colleague', 'searching', 'unavailable')),
  proposed_part text,
  reference text,
  origin text,
  condition text,
  price_amount integer check (price_amount is null or price_amount >= 0),
  price_type text check (price_type is null or price_type in ('fixed', 'negotiable')),
  availability text,
  location text,
  warranty text,
  compatibility_check text not null default 'unconfirmed' check (compatibility_check in ('reference', 'visual', 'other', 'unconfirmed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(request_id, seller_org_id)
);

create table if not exists public.request_photos (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.part_requests(id) on delete cascade,
  storage_path text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.request_events (
  id bigint generated always as identity primary key,
  request_id uuid not null references public.part_requests(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  detail text,
  created_at timestamptz not null default now()
);

create index if not exists part_requests_garage_created_idx on public.part_requests(garage_org_id, created_at desc);
create index if not exists part_requests_status_idx on public.part_requests(status, created_at desc);
create index if not exists request_matches_seller_status_idx on public.request_matches(seller_org_id, status, created_at desc);
create index if not exists offers_request_idx on public.offers(request_id, created_at desc);

create or replace function public.current_profile_role()
returns text language sql stable security definer set search_path = ''
as $$
  select p.role from public.profiles p
  left join public.organizations o on o.id = p.organization_id
  where p.id = (select auth.uid()) and (p.role = 'admin' or coalesce(o.active, false))
$$;

create or replace function public.current_organization_id()
returns uuid language sql stable security definer set search_path = ''
as $$
  select p.organization_id from public.profiles p
  left join public.organizations o on o.id = p.organization_id
  where p.id = (select auth.uid()) and (p.role = 'admin' or coalesce(o.active, false))
$$;

create or replace function public.is_current_garage_owner(p_request_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.part_requests r
    where r.id = p_request_id and r.garage_org_id = (select public.current_organization_id())
  )
$$;

create or replace function public.is_current_seller_matched(p_request_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.request_matches m
    where m.request_id = p_request_id and m.seller_org_id = (select public.current_organization_id())
  )
$$;

create or replace function public.can_access_request(p_request_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select (select public.current_profile_role()) = 'admin'
    or (select public.is_current_garage_owner(p_request_id))
    or (select public.is_current_seller_matched(p_request_id))
$$;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  org_id uuid;
  user_role text;
  org_name text;
  user_phone text;
begin
  user_role := coalesce(new.raw_user_meta_data ->> 'role', 'garage');
  if user_role not in ('garage', 'seller') then user_role := 'garage'; end if;
  user_phone := coalesce(new.raw_user_meta_data ->> 'phone', '');
  org_name := coalesce(new.raw_user_meta_data ->> 'organization_name', new.email, 'Nouvelle organisation');
  insert into public.organizations(name, kind, phone, district)
  values (org_name, user_role, user_phone, coalesce(new.raw_user_meta_data ->> 'district', 'Dakar'))
  returning id into org_id;
  insert into public.profiles(id, organization_id, role, display_name, phone)
  values (new.id, org_id, user_role, coalesce(new.raw_user_meta_data ->> 'display_name', org_name), nullif(user_phone, ''));
  if user_role = 'seller' then
    insert into public.seller_profiles(organization_id, display_name)
    values (org_id, org_name);
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_piece_directe on auth.users;
create trigger on_auth_user_created_piece_directe
after insert on auth.users for each row execute function public.handle_new_auth_user();

alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.seller_profiles enable row level security;
alter table public.part_requests enable row level security;
alter table public.request_matches enable row level security;
alter table public.offers enable row level security;
alter table public.request_photos enable row level security;
alter table public.request_events enable row level security;

create policy "organizations_read_own_or_admin" on public.organizations for select to authenticated
using (
  id = (select public.current_organization_id())
  or exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.organization_id = id)
  or (select public.current_profile_role()) = 'admin'
);
create policy "admin_update_organizations" on public.organizations for update to authenticated
using ((select public.current_profile_role()) = 'admin')
with check ((select public.current_profile_role()) = 'admin');

create policy "profiles_read_self_or_admin" on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.current_profile_role()) = 'admin');
create policy "admin_update_profiles" on public.profiles for update to authenticated
using ((select public.current_profile_role()) = 'admin')
with check ((select public.current_profile_role()) = 'admin');

create policy "seller_profiles_read_for_matching" on public.seller_profiles for select to authenticated
using (active or organization_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin');
create policy "seller_profiles_manage_own_or_admin" on public.seller_profiles for all to authenticated
using (organization_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin')
with check (organization_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin');

create policy "requests_read_owner_match_or_admin" on public.part_requests for select to authenticated
using (
  garage_org_id = (select public.current_organization_id())
  or (select public.current_profile_role()) = 'admin'
  or (select public.is_current_seller_matched(id))
);
create policy "garage_insert_own_request" on public.part_requests for insert to authenticated
with check ((select public.current_profile_role()) = 'garage' and garage_org_id = (select public.current_organization_id()) and created_by = (select auth.uid()));
create policy "garage_or_admin_update_request" on public.part_requests for update to authenticated
using (garage_org_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin')
with check (garage_org_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin');

create policy "matches_read_participants" on public.request_matches for select to authenticated
using (
  seller_org_id = (select public.current_organization_id())
  or (select public.current_profile_role()) = 'admin'
  or (select public.is_current_garage_owner(request_id))
);
create policy "garage_or_admin_create_matches" on public.request_matches for insert to authenticated
with check (
  (select public.current_profile_role()) = 'admin'
  or ((select public.current_profile_role()) = 'garage'
    and (select public.is_current_garage_owner(request_id))
    and exists (select 1 from public.seller_profiles s where s.organization_id = seller_org_id and s.active))
);
create policy "seller_or_admin_update_match" on public.request_matches for update to authenticated
using (seller_org_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin')
with check (seller_org_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin');

create policy "offers_read_participants" on public.offers for select to authenticated
using (
  seller_org_id = (select public.current_organization_id())
  or (select public.current_profile_role()) = 'admin'
  or (select public.is_current_garage_owner(request_id))
);
create policy "matched_seller_insert_offer" on public.offers for insert to authenticated
with check (seller_org_id = (select public.current_organization_id()) and (select public.is_current_seller_matched(request_id)));
create policy "seller_or_admin_update_offer" on public.offers for update to authenticated
using (seller_org_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin')
with check (seller_org_id = (select public.current_organization_id()) or (select public.current_profile_role()) = 'admin');

create or replace function public.sync_offer_request_status()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  update public.part_requests
  set status = 'offers_received', updated_at = now()
  where id = new.request_id and status in ('routed', 'needs_admin');
  return new;
end;
$$;
drop trigger if exists after_offer_saved_piece_directe on public.offers;
create trigger after_offer_saved_piece_directe
after insert or update on public.offers for each row execute function public.sync_offer_request_status();

create policy "photos_read_request_participants" on public.request_photos for select to authenticated
using ((select public.can_access_request(request_id)));
create policy "garage_add_photos_to_own_request" on public.request_photos for insert to authenticated
with check ((select public.is_current_garage_owner(request_id)));

create policy "events_read_participants" on public.request_events for select to authenticated
using ((select public.can_access_request(request_id)));
create policy "participants_add_events" on public.request_events for insert to authenticated
with check (actor_id = (select auth.uid()) and (select public.can_access_request(request_id)));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('request-photos', 'request-photos', false, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "request_photo_read_participants" on storage.objects for select to authenticated
using (
  bucket_id = 'request-photos' and (
    select public.can_access_request((storage.foldername(name))[1]::uuid)
  )
);
create policy "garage_upload_request_photo" on storage.objects for insert to authenticated
with check (
  bucket_id = 'request-photos'
  and (select public.current_profile_role()) = 'garage'
  and (select public.is_current_garage_owner((storage.foldername(name))[1]::uuid))
);

-- Table privileges are required in addition to RLS policies. RLS limits each
-- operation to the rows allowed above; these grants only make the API calls
-- available to authenticated users so the policies can evaluate them.
grant usage on schema public to authenticated;
grant select, insert, update on table
  public.organizations,
  public.profiles,
  public.seller_profiles,
  public.part_requests,
  public.request_matches,
  public.offers,
  public.request_photos,
  public.request_events
to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- To grant the first administrator after signup, run this in the Supabase SQL editor:
-- update public.profiles set role = 'admin' where id = 'AUTH_USER_UUID';
