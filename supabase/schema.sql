-- =====================================================================
-- Main Tendue — Supabase schema
-- Run this whole file once in the Supabase SQL Editor.
-- =====================================================================

-- ---------- Tables ----------------------------------------------------

create table if not exists public.profiles (
  id              uuid primary key references auth.users (id) on delete cascade,
  full_name       text not null default '',
  avatar_url      text,
  role            text not null default 'volunteer' check (role in ('volunteer', 'organizer')),
  trust_level     smallint not null default 1 check (trust_level between 1 and 3),
  points          integer not null default 0,
  validated_count integer not null default 0,
  created_at      timestamptz not null default now()
);

create table if not exists public.initiatives (
  id                 uuid primary key default gen_random_uuid(),
  organizer_id       uuid not null references public.profiles (id) on delete cascade,
  title              text not null check (char_length(title) between 3 and 120),
  description        text not null default '',
  category           text not null check (category in ('proprete', 'plantation', 'solidarite', 'education', 'communaute')),
  image_url          text,
  location           text not null,
  date               timestamptz not null,
  max_participants   integer not null check (max_participants between 1 and 1000),
  registration_mode  text not null default 'auto' check (registration_mode in ('auto', 'approval')),
  participants_count integer not null default 0,
  before_photos      text[] not null default '{}', -- "avant" photos
  result_photos      text[] not null default '{}', -- "après" photos
  created_at         timestamptz not null default now()
);

alter table public.initiatives add column if not exists before_photos text[] not null default '{}';

-- pending   : waiting for organizer approval
-- confirmed : registered (place taken)
-- validated : participation validated by organizer -> points awarded
-- rejected  : request refused
create table if not exists public.registrations (
  id            uuid primary key default gen_random_uuid(),
  initiative_id uuid not null references public.initiatives (id) on delete cascade,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  status        text not null default 'pending' check (status in ('pending', 'confirmed', 'validated', 'rejected')),
  created_at    timestamptz not null default now(),
  unique (initiative_id, user_id) -- no duplicate registrations
);

create table if not exists public.badges (
  id          text primary key,
  name        text not null,
  description text not null,
  icon        text not null,
  threshold   integer not null -- validated participations needed
);

create table if not exists public.user_badges (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  badge_id  text not null references public.badges (id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create index if not exists initiatives_date_idx on public.initiatives (date);
create index if not exists registrations_user_idx on public.registrations (user_id);
create index if not exists profiles_points_idx on public.profiles (points desc);

insert into public.badges (id, name, description, icon, threshold) values
  ('first',   'Premier pas', 'Première participation validée', 'footprints', 1),
  ('engaged', 'Engagé',      '3 participations validées',      'flame',      3),
  ('pillar',  'Pilier',      '5 participations validées',      'award',      5),
  ('hero',    'Héros local', '10 participations validées',     'crown',      10)
on conflict (id) do nothing;

-- ---------- Profile on sign-up ----------------------------------------

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case when new.raw_user_meta_data ->> 'role' = 'organizer' then 'organizer' else 'volunteer' end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Business logic (RPC) ---------------------------------------

-- Join an initiative: respects capacity, prevents duplicates.
create or replace function public.join_initiative(p_initiative uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_ini public.initiatives;
  v_status text;
begin
  if v_uid is null then raise exception 'Connexion requise'; end if;

  select * into v_ini from public.initiatives where id = p_initiative for update;
  if not found then raise exception 'Initiative introuvable'; end if;
  if v_ini.organizer_id = v_uid then raise exception 'Vous organisez cette initiative'; end if;
  if v_ini.date < now() then raise exception 'Initiative terminée'; end if;
  if exists (select 1 from public.registrations where initiative_id = p_initiative and user_id = v_uid) then
    raise exception 'Vous êtes déjà inscrit';
  end if;

  if v_ini.registration_mode = 'auto' then
    if v_ini.participants_count >= v_ini.max_participants then raise exception 'Initiative complète'; end if;
    v_status := 'confirmed';
    update public.initiatives set participants_count = participants_count + 1 where id = p_initiative;
  else
    v_status := 'pending';
  end if;

  insert into public.registrations (initiative_id, user_id, status) values (p_initiative, v_uid, v_status);
  return v_status;
end $$;

-- Organizer actions: approve | reject | validate.
-- Points (50) are only granted on 'validate', never on simple registration.
create or replace function public.review_registration(p_registration uuid, p_action text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_reg public.registrations;
  v_ini public.initiatives;
  v_count integer;
  v_org_validated integer;
begin
  select * into v_reg from public.registrations where id = p_registration for update;
  if not found then raise exception 'Inscription introuvable'; end if;
  select * into v_ini from public.initiatives where id = v_reg.initiative_id for update;
  if v_ini.organizer_id <> auth.uid() then raise exception 'Action réservée à l''organisateur'; end if;

  if p_action = 'approve' and v_reg.status = 'pending' then
    if v_ini.participants_count >= v_ini.max_participants then raise exception 'Initiative complète'; end if;
    update public.registrations set status = 'confirmed' where id = v_reg.id;
    update public.initiatives set participants_count = participants_count + 1 where id = v_ini.id;
    return 'confirmed';

  elsif p_action = 'reject' and v_reg.status in ('pending', 'confirmed') then
    if v_reg.status = 'confirmed' then
      update public.initiatives set participants_count = participants_count - 1 where id = v_ini.id;
    end if;
    update public.registrations set status = 'rejected' where id = v_reg.id;
    return 'rejected';

  elsif p_action = 'validate' and v_reg.status = 'confirmed' then
    update public.registrations set status = 'validated' where id = v_reg.id;
    update public.profiles
      set points = points + 50, validated_count = validated_count + 1
      where id = v_reg.user_id
      returning validated_count into v_count;

    insert into public.user_badges (user_id, badge_id)
      select v_reg.user_id, b.id from public.badges b where b.threshold <= v_count
      on conflict do nothing;

    -- Organizer trust grows with validated participations on their initiatives.
    select count(*) into v_org_validated
      from public.registrations r join public.initiatives i on i.id = r.initiative_id
      where i.organizer_id = v_ini.organizer_id and r.status = 'validated';
    update public.profiles
      set trust_level = greatest(trust_level, case when v_org_validated >= 10 then 3 when v_org_validated >= 3 then 2 else 1 end)
      where id = v_ini.organizer_id;
    return 'validated';
  end if;

  raise exception 'Action impossible pour ce statut';
end $$;

-- ---------- Table privileges (RLS below decides which rows) -------------

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.initiatives, public.badges, public.user_badges to anon, authenticated;
grant select on public.registrations to authenticated;
grant insert, delete on public.initiatives to authenticated;

-- ---------- Row Level Security ----------------------------------------

alter table public.profiles      enable row level security;
alter table public.initiatives   enable row level security;
alter table public.registrations enable row level security;
alter table public.badges        enable row level security;
alter table public.user_badges   enable row level security;

-- profiles: public read, owner edits name/avatar/role only (points & trust are server-side)
drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
revoke update on public.profiles from anon, authenticated;
grant update (full_name, avatar_url, role) on public.profiles to authenticated;

-- initiatives: public read, only organizers create, owner edits
drop policy if exists "initiatives read" on public.initiatives;
create policy "initiatives read" on public.initiatives for select using (true);
drop policy if exists "initiatives insert organizer" on public.initiatives;
create policy "initiatives insert organizer" on public.initiatives for insert with check (
  organizer_id = auth.uid()   -- any member can publish; they can also join others' initiatives
  and participants_count = 0
);
drop policy if exists "initiatives update own" on public.initiatives;
create policy "initiatives update own" on public.initiatives for update using (organizer_id = auth.uid()) with check (organizer_id = auth.uid());
drop policy if exists "initiatives delete own" on public.initiatives;
create policy "initiatives delete own" on public.initiatives for delete using (organizer_id = auth.uid());
revoke update on public.initiatives from anon, authenticated;
grant update (title, description, category, image_url, location, date, max_participants, registration_mode, before_photos, result_photos)
  on public.initiatives to authenticated;

-- registrations: visible to the volunteer and to the organizer; writes only through RPCs
drop policy if exists "registrations read" on public.registrations;
create policy "registrations read" on public.registrations for select using (
  user_id = auth.uid()
  or exists (select 1 from public.initiatives i where i.id = initiative_id and i.organizer_id = auth.uid())
);

drop policy if exists "badges read" on public.badges;
create policy "badges read" on public.badges for select using (true);
drop policy if exists "user_badges read" on public.user_badges;
create policy "user_badges read" on public.user_badges for select using (true);

grant execute on function public.join_initiative(uuid) to authenticated;
grant execute on function public.review_registration(uuid, text) to authenticated;
revoke execute on function public.join_initiative(uuid) from anon;
revoke execute on function public.review_registration(uuid, text) from anon;

-- ---------- Storage (images) -------------------------------------------

insert into storage.buckets (id, name, public) values ('images', 'images', true)
on conflict (id) do nothing;

drop policy if exists "images read" on storage.objects;
create policy "images read" on storage.objects for select using (bucket_id = 'images');
drop policy if exists "images upload own folder" on storage.objects;
create policy "images upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = auth.uid()::text);
