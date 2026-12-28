-- EROGDPS List: schema + moderator role
-- Run this entire script in Supabase Dashboard -> SQL Editor -> New query.

create table if not exists public.moderators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id bigint primary key,
  name text not null,
  points bigint not null default 0,
  avatar text not null default '',
  role text not null default 'Player',
  joined text not null default '',
  bio text not null default '',
  completions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.levels (
  id bigint primary key,
  name text not null,
  creator text not null default '',
  difficulty text not null default 'Extreme Demon',
  position integer not null default 1,
  description text not null default '',
  verifier text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.is_erogdps_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.moderators
    where user_id = (select auth.uid())
  );
$$;

alter table public.moderators enable row level security;
alter table public.players enable row level security;
alter table public.levels enable row level security;

drop policy if exists "Moderators can read their own role" on public.moderators;
create policy "Moderators can read their own role"
on public.moderators for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Public can read players" on public.players;
create policy "Public can read players"
on public.players for select
to anon, authenticated
using (true);

drop policy if exists "Moderators can insert players" on public.players;
create policy "Moderators can insert players"
on public.players for insert
to authenticated
with check (public.is_erogdps_moderator());

drop policy if exists "Moderators can update players" on public.players;
create policy "Moderators can update players"
on public.players for update
to authenticated
using (public.is_erogdps_moderator())
with check (public.is_erogdps_moderator());

drop policy if exists "Moderators can delete players" on public.players;
create policy "Moderators can delete players"
on public.players for delete
to authenticated
using (public.is_erogdps_moderator());

drop policy if exists "Public can read levels" on public.levels;
create policy "Public can read levels"
on public.levels for select
to anon, authenticated
using (true);

drop policy if exists "Moderators can insert levels" on public.levels;
create policy "Moderators can insert levels"
on public.levels for insert
to authenticated
with check (public.is_erogdps_moderator());

drop policy if exists "Moderators can update levels" on public.levels;
create policy "Moderators can update levels"
on public.levels for update
to authenticated
using (public.is_erogdps_moderator())
with check (public.is_erogdps_moderator());

drop policy if exists "Moderators can delete levels" on public.levels;
create policy "Moderators can delete levels"
on public.levels for delete
to authenticated
using (public.is_erogdps_moderator());

-- Assign the already-created Auth account as the Levkaaa moderator.
insert into public.moderators (user_id, username)
select id, 'Levkaaa'
from auth.users
where lower(email) = lower('crgd20@gmail.com')
on conflict (user_id) do update set username = excluded.username;

grant select on public.players, public.levels to anon, authenticated;
grant insert, update, delete on public.players, public.levels to authenticated;
grant select on public.moderators to authenticated;

-- Demo entries from the current site prototype. Safe to re-run.
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10001,'Nova',2450,'','Player','2025','Consistency is everything.','["Acheron", "Tidal Wave", "Kyouki"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10002,'Luma',2180,'','Player','2025','Always chasing the next challenge.','["Slaughterhouse", "Silent Clubstep"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10003,'Vortex',1940,'','Player','2024','','["Zodiac", "Sakupen Circles"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10004,'Aster',1720,'','Moderator','2024','','["Tidal Wave"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10005,'Pixel',1490,'','Player','2025','','["Bloodbath", "Artificial Ascent"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10006,'Kairo',1210,'','Player','2026','','["Cataclysm"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10007,'Mira',980,'','Player','2026','','["Acu"]'::jsonb) on conflict (id) do nothing;
insert into public.players (id,name,points,avatar,role,joined,bio,completions) values (10008,'Echo',760,'','Player','2026','','["Nine Circles"]'::jsonb) on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810001,'Acheron','Ryamu','Extreme Demon',1,'A brutal high-end challenge.','Zoink') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810002,'Tidal Wave','OniLink','Extreme Demon',2,'An iconic wave-focused challenge.','Zoink') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810003,'Slaughterhouse','GDSheriff','Extreme Demon',3,'A demanding test of precision.','Doggie') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810004,'Kyouki','Diamond','Extreme Demon',4,'A fast-paced extreme challenge.','Diamond') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810005,'Silent Clubstep','Play','Extreme Demon',5,'A legendary community challenge.','Presta') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810006,'Zodiac','TeamN2','Extreme Demon',6,'A long-form endurance level.','FunnyGame') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810007,'Bloodbath','Riot','Extreme Demon',7,'A classic extreme demon.','Riot') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810008,'Artificial Ascent','Viprin','Extreme Demon',8,'A polished collaborative level.','Sunix') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810009,'Cataclysm','GDSheriff','Extreme Demon',9,'A landmark extreme demon.','GDSheriff') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810010,'Acu','Neigefeu','Extreme Demon',10,'A popular entry-level extreme demon.','Neigefeu') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810011,'Nine Circles','Zobros','Hard Demon',11,'A classic wave challenge.','Zobros') on conflict (id) do nothing;
insert into public.levels (id,name,creator,difficulty,position,description,verifier) values (810012,'Future Funk','JonathanGD','Insane Demon',12,'A long and memorable challenge.','JonathanGD') on conflict (id) do nothing;
