-- ============================================================================
-- TEMURLANG CHESS - Complete PostgreSQL / Supabase Database Schema
-- ============================================================================
-- Run this script in Supabase SQL Editor (or via `supabase db push`).
-- Includes: Tables, Indexes, Triggers, RPC Functions, RLS Policies, Realtime.
-- ============================================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) >= 3 and char_length(username) <= 24),
  display_name text,
  avatar_url text,
  country text default 'UZ',
  bio text default '',
  rating integer not null default 1200 check (rating >= 100 and rating <= 4000),
  peak_rating integer not null default 1200 check (peak_rating >= 100 and peak_rating <= 4000),
  games_played integer not null default 0 check (games_played >= 0),
  wins integer not null default 0 check (wins >= 0),
  losses integer not null default 0 check (losses >= 0),
  draws integer not null default 0 check (draws >= 0),
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  is_banned boolean not null default false,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'uz', 'ru')),
  theme_mode text not null default 'dark' check (theme_mode in ('dark', 'light')),
  board_theme text not null default 'obsidian-gold',
  piece_theme text not null default 'royal-staunton',
  sound_enabled boolean not null default true,
  last_seen_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_rating on public.profiles (rating desc);
create index if not exists idx_profiles_username on public.profiles (lower(username));

-- ============================================================================
-- 2. GAMES
-- ============================================================================
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  room_code text unique,
  mode text not null default 'online' check (mode in ('online', 'private', 'matchmaking', 'computer', 'local')),
  status text not null default 'waiting' check (status in ('waiting', 'active', 'completed', 'aborted')),
  white_id uuid references public.profiles(id) on delete set null,
  black_id uuid references public.profiles(id) on delete set null,
  white_username text not null default 'White',
  black_username text not null default 'Black',
  time_control_initial_sec integer not null default 600 check (time_control_initial_sec >= 0),
  time_control_increment_sec integer not null default 0 check (time_control_increment_sec >= 0),
  white_time_ms integer not null default 600000 check (white_time_ms >= 0),
  black_time_ms integer not null default 600000 check (black_time_ms >= 0),
  fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  pgn text not null default '',
  turn text not null default 'w' check (turn in ('w', 'b')),
  result text not null default '*' check (result in ('1-0', '0-1', '1/2-1/2', '*')),
  termination text check (termination in (
    'checkmate', 'resignation', 'timeout', 'stalemate',
    'insufficient_material', 'threefold_repetition', 'fifty_move',
    'draw_agreement', 'aborted'
  )),
  winner_id uuid references public.profiles(id) on delete set null,
  draw_offer_by uuid references public.profiles(id) on delete set null,
  is_rated boolean not null default true,
  white_rating_before integer,
  black_rating_before integer,
  white_rating_after integer,
  black_rating_after integer,
  last_move_at timestamptz default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_games_room_code on public.games (room_code) where room_code is not null;
create index if not exists idx_games_status_created on public.games (status, created_at desc);
create index if not exists idx_games_white_id on public.games (white_id);
create index if not exists idx_games_black_id on public.games (black_id);

-- ============================================================================
-- 3. MOVES
-- ============================================================================
create table if not exists public.moves (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  move_number integer not null check (move_number >= 1),
  ply integer not null check (ply >= 1),
  color text not null check (color in ('w', 'b')),
  san text not null,
  uci text not null,
  from_square text not null,
  to_square text not null,
  promotion text,
  fen_after text not null,
  time_remaining_ms integer,
  player_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (game_id, ply)
);

create index if not exists idx_moves_game_ply on public.moves (game_id, ply asc);

-- ============================================================================
-- 4. RATING HISTORY
-- ============================================================================
create table if not exists public.rating_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id uuid references public.games(id) on delete set null,
  rating_before integer not null,
  rating_after integer not null,
  delta integer not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rating_history_user on public.rating_history (user_id, created_at desc);

-- ============================================================================
-- 5. TOURNAMENTS, PARTICIPANTS & MATCHES
-- ============================================================================
create table if not exists public.tournaments (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  description text not null default '',
  format text not null default 'swiss' check (format in ('swiss', 'arena', 'knockout')),
  time_control text not null default '10+0',
  max_participants integer not null default 64 check (max_participants >= 2),
  min_rating integer not null default 0 check (min_rating >= 0),
  status text not null default 'registration_open' check (status in (
    'upcoming', 'registration_open', 'in_progress', 'completed', 'cancelled'
  )),
  starts_at timestamptz not null,
  ends_at timestamptz,
  prize_pool text not null default 'TemurLang Grand Trophy',
  is_featured boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tournaments_status_starts on public.tournaments (status, starts_at asc);

create table if not exists public.tournament_participants (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  score numeric(5,1) not null default 0.0,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  tiebreak numeric(6,2) not null default 0.0,
  seed integer,
  status text not null default 'registered' check (status in ('registered', 'active', 'withdrawn')),
  joined_at timestamptz not null default now(),
  unique (tournament_id, user_id)
);

create index if not exists idx_tournament_participants_standings
  on public.tournament_participants (tournament_id, score desc, tiebreak desc);

create table if not exists public.tournament_matches (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round integer not null check (round >= 1),
  white_id uuid references public.profiles(id) on delete set null,
  black_id uuid references public.profiles(id) on delete set null,
  game_id uuid references public.games(id) on delete set null,
  result text not null default '*' check (result in ('1-0', '0-1', '1/2-1/2', '*')),
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'completed', 'bye')),
  scheduled_at timestamptz default now()
);

-- ============================================================================
-- 6. ACHIEVEMENTS & USER ACHIEVEMENTS
-- ============================================================================
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  description text not null,
  icon text not null default 'crown',
  category text not null default 'general',
  points integer not null default 10
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);

-- ============================================================================
-- 7. NOTIFICATIONS & REPORTS & MATCHMAKING QUEUE
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null default 'system',
  title text not null,
  message text not null,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications (user_id, is_read, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  reported_user_id uuid references public.profiles(id) on delete set null,
  game_id uuid references public.games(id) on delete set null,
  reason text not null,
  details text not null default '',
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  resolved_by uuid references public.profiles(id) on delete set null,
  resolution_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.matchmaking_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references public.profiles(id) on delete cascade,
  rating integer not null default 1200,
  time_control_initial_sec integer not null default 600,
  time_control_increment_sec integer not null default 0,
  status text not null default 'searching' check (status in ('searching', 'matched', 'cancelled')),
  matched_game_id uuid references public.games(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. HELPER FUNCTIONS & SECURITY TRIGGERS
-- ============================================================================

-- Generic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_games_updated_at on public.games;
create trigger trg_games_updated_at
  before update on public.games
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tournaments_updated_at on public.tournaments;
create trigger trg_tournaments_updated_at
  before update on public.tournaments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_reports_updated_at on public.reports;
create trigger trg_reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Helper: check if current user is admin/moderator
create or replace function public.is_admin_or_mod(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid and role in ('admin', 'moderator') and is_banned = false
  );
$$;

create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = uid and role = 'admin' and is_banned = false
  );
$$;

-- Prevent non-admin users from altering role, ban status, or rating stats directly
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow postgres/service_role or internal SECURITY DEFINER triggers (when auth.uid() is null)
  if auth.uid() is not null and not public.is_admin(auth.uid()) then
    if new.role is distinct from old.role
       or new.is_banned is distinct from old.is_banned
       or new.rating is distinct from old.rating
       or new.peak_rating is distinct from old.peak_rating
       or new.games_played is distinct from old.games_played
       or new.wins is distinct from old.wins
       or new.losses is distinct from old.losses
       or new.draws is distinct from old.draws then
      raise exception 'Unauthorized modification of protected profile fields';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- Auto-create profile when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_display text;
begin
  v_username := coalesce(
    nullif(regexp_replace(coalesce(new.raw_user_meta_data->>'username', ''), '[^a-zA-Z0-9_]', '', 'g'), ''),
    'player_' || substr(replace(new.id::text, '-', ''), 1, 8)
  );

  -- Ensure uniqueness if collision
  if exists (select 1 from public.profiles where lower(username) = lower(v_username)) then
    v_username := substr(v_username, 1, 16) || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;

  v_display := coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), v_username);

  insert into public.profiles (id, username, display_name, preferred_language)
  values (
    new.id,
    v_username,
    v_display,
    coalesce(nullif(new.raw_user_meta_data->>'preferred_language', ''), 'en')
  )
  on conflict (id) do nothing;

  insert into public.notifications (user_id, type, title, message, link)
  values (
    new.id,
    'welcome',
    'Welcome to TemurLang Chess',
    'Your royal board is ready. Play rated matches, sharpen tactics, and climb the global leaderboard.',
    '/play'
  );

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 9. GAMEPLAY, MULTIPLAYER, TOURNAMENT & ADMIN RPC FUNCTIONS
-- ============================================================================

-- Generate short room code
create or replace function public.generate_room_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := '';
  i int;
begin
  for i in 1..6 loop
    code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;
  return code;
end;
$$;

-- Create private room
create or replace function public.create_private_game(
  p_time_initial integer default 600,
  p_time_increment integer default 0,
  p_color text default 'random',
  p_is_rated boolean default true
)
returns public.games
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_code text;
  v_assign_white boolean;
  v_game public.games;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found then
    raise exception 'Profile not found';
  end if;
  if v_profile.is_banned then
    raise exception 'Account is suspended';
  end if;

  loop
    v_code := public.generate_room_code();
    exit when not exists (select 1 from public.games where room_code = v_code and status in ('waiting', 'active'));
  end loop;

  if p_color = 'white' then
    v_assign_white := true;
  elsif p_color = 'black' then
    v_assign_white := false;
  else
    v_assign_white := (random() < 0.5);
  end if;

  insert into public.games (
    room_code, mode, status,
    white_id, black_id,
    white_username, black_username,
    time_control_initial_sec, time_control_increment_sec,
    white_time_ms, black_time_ms,
    is_rated,
    white_rating_before, black_rating_before
  ) values (
    v_code, 'private', 'waiting',
    case when v_assign_white then v_uid else null end,
    case when not v_assign_white then v_uid else null end,
    case when v_assign_white then v_profile.username else 'Waiting...' end,
    case when not v_assign_white then v_profile.username else 'Waiting...' end,
    p_time_initial, p_time_increment,
    p_time_initial * 1000, p_time_initial * 1000,
    p_is_rated,
    case when v_assign_white then v_profile.rating else null end,
    case when not v_assign_white then v_profile.rating else null end
  )
  returning * into v_game;

  return v_game;
end;
$$;

-- Join private game by room code
create or replace function public.join_game_by_code(p_room_code text)
returns public.games
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_game public.games;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.is_banned then
    raise exception 'Valid active profile required';
  end if;

  select * into v_game
  from public.games
  where room_code = upper(trim(p_room_code))
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  -- If user is already in this game, return it
  if v_game.white_id = v_uid or v_game.black_id = v_uid then
    return v_game;
  end if;

  if v_game.status <> 'waiting' then
    raise exception 'Game is no longer accepting players';
  end if;

  if v_game.white_id is null then
    update public.games
    set white_id = v_uid,
        white_username = v_profile.username,
        white_rating_before = v_profile.rating,
        status = 'active',
        last_move_at = now()
    where id = v_game.id
    returning * into v_game;
  elsif v_game.black_id is null then
    update public.games
    set black_id = v_uid,
        black_username = v_profile.username,
        black_rating_before = v_profile.rating,
        status = 'active',
        last_move_at = now()
    where id = v_game.id
    returning * into v_game;
  else
    raise exception 'Room is already full';
  end if;

  return v_game;
end;
$$;

-- Matchmaking: pair with compatible searching opponent or enter queue
create or replace function public.find_or_queue_match(
  p_time_initial integer default 600,
  p_time_increment integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_me public.profiles;
  v_opp_queue public.matchmaking_queue;
  v_opp_profile public.profiles;
  v_game public.games;
  v_me_white boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_me from public.profiles where id = v_uid;
  if not found or v_me.is_banned then
    raise exception 'Active profile required';
  end if;

  -- Clean stale queue entries older than 10 minutes
  delete from public.matchmaking_queue
  where status = 'searching' and created_at < now() - interval '10 minutes';

  -- Look for opponent with same time control
  select * into v_opp_queue
  from public.matchmaking_queue
  where status = 'searching'
    and user_id <> v_uid
    and time_control_initial_sec = p_time_initial
    and time_control_increment_sec = p_time_increment
  order by abs(rating - v_me.rating) asc, created_at asc
  limit 1
  for update skip locked;

  if found then
    select * into v_opp_profile from public.profiles where id = v_opp_queue.user_id;
    v_me_white := (random() < 0.5);

    insert into public.games (
      mode, status,
      white_id, black_id,
      white_username, black_username,
      time_control_initial_sec, time_control_increment_sec,
      white_time_ms, black_time_ms,
      is_rated,
      white_rating_before, black_rating_before
    ) values (
      'matchmaking', 'active',
      case when v_me_white then v_me.id else v_opp_profile.id end,
      case when v_me_white then v_opp_profile.id else v_me.id end,
      case when v_me_white then v_me.username else v_opp_profile.username end,
      case when v_me_white then v_opp_profile.username else v_me.username end,
      p_time_initial, p_time_increment,
      p_time_initial * 1000, p_time_initial * 1000,
      true,
      case when v_me_white then v_me.rating else v_opp_profile.rating end,
      case when v_me_white then v_opp_profile.rating else v_me.rating end
    )
    returning * into v_game;

    update public.matchmaking_queue
    set status = 'matched', matched_game_id = v_game.id
    where id = v_opp_queue.id;

    insert into public.matchmaking_queue (
      user_id, rating, time_control_initial_sec, time_control_increment_sec, status, matched_game_id
    ) values (
      v_uid, v_me.rating, p_time_initial, p_time_increment, 'matched', v_game.id
    )
    on conflict (user_id) do update
      set status = 'matched',
          matched_game_id = v_game.id,
          rating = v_me.rating,
          time_control_initial_sec = p_time_initial,
          time_control_increment_sec = p_time_increment,
          created_at = now();

    return jsonb_build_object('matched', true, 'game', to_jsonb(v_game));
  else
    insert into public.matchmaking_queue (
      user_id, rating, time_control_initial_sec, time_control_increment_sec, status, matched_game_id
    ) values (
      v_uid, v_me.rating, p_time_initial, p_time_increment, 'searching', null
    )
    on conflict (user_id) do update
      set status = 'searching',
          matched_game_id = null,
          rating = v_me.rating,
          time_control_initial_sec = p_time_initial,
          time_control_increment_sec = p_time_increment,
          created_at = now();

    return jsonb_build_object('matched', false);
  end if;
end;
$$;

create or replace function public.cancel_matchmaking()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.matchmaking_queue where user_id = auth.uid();
end;
$$;

-- Submit move atomically in online/private/matchmaking game
create or replace function public.submit_game_move(
  p_game_id uuid,
  p_san text,
  p_uci text,
  p_from text,
  p_to text,
  p_promotion text,
  p_fen_after text,
  p_pgn text,
  p_turn text,
  p_white_time_ms integer,
  p_black_time_ms integer
)
returns public.games
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_game public.games;
  v_ply integer;
  v_move_number integer;
  v_mover_color text;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_game from public.games where id = p_game_id for update;
  if not found then
    raise exception 'Game not found';
  end if;

  if v_game.status <> 'active' then
    raise exception 'Game is not active';
  end if;

  -- Verify turn ownership
  if v_game.turn = 'w' and v_game.white_id <> v_uid then
    raise exception 'Not your turn (White)';
  end if;
  if v_game.turn = 'b' and v_game.black_id <> v_uid then
    raise exception 'Not your turn (Black)';
  end if;

  v_mover_color := v_game.turn;
  select coalesce(max(ply), 0) + 1 into v_ply from public.moves where game_id = p_game_id;
  v_move_number := ((v_ply - 1) / 2) + 1;

  insert into public.moves (
    game_id, move_number, ply, color, san, uci, from_square, to_square,
    promotion, fen_after, time_remaining_ms, player_id
  ) values (
    p_game_id, v_move_number, v_ply, v_mover_color, p_san, p_uci, p_from, p_to,
    p_promotion, p_fen_after,
    case when v_mover_color = 'w' then p_white_time_ms else p_black_time_ms end,
    v_uid
  );

  update public.games
  set fen = p_fen_after,
      pgn = p_pgn,
      turn = p_turn,
      white_time_ms = greatest(0, p_white_time_ms),
      black_time_ms = greatest(0, p_black_time_ms),
      draw_offer_by = null,
      last_move_at = now()
  where id = p_game_id
  returning * into v_game;

  return v_game;
end;
$$;

-- Complete a game and update Elo ratings & stats atomically
create or replace function public.finish_game(
  p_game_id uuid,
  p_result text,
  p_termination text,
  p_winner_id uuid default null
)
returns public.games
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_game public.games;
  v_white public.profiles;
  v_black public.profiles;
  v_expected_w numeric;
  v_score_w numeric;
  v_k integer := 24;
  v_delta_w integer := 0;
  v_delta_b integer := 0;
  v_new_w integer;
  v_new_b integer;
  v_ach_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_game from public.games where id = p_game_id for update;
  if not found then
    raise exception 'Game not found';
  end if;

  if v_game.white_id <> v_uid and v_game.black_id <> v_uid and not public.is_admin_or_mod(v_uid) then
    raise exception 'Not authorized to finish this game';
  end if;

  if v_game.status = 'completed' or v_game.status = 'aborted' then
    return v_game;
  end if;

  if p_termination = 'aborted' then
    update public.games
    set status = 'aborted', result = '*', termination = 'aborted'
    where id = p_game_id
    returning * into v_game;
    return v_game;
  end if;

  if v_game.white_id is not null and v_game.black_id is not null and v_game.white_id <> v_game.black_id then
    select * into v_white from public.profiles where id = v_game.white_id for update;
    select * into v_black from public.profiles where id = v_game.black_id for update;

    if v_game.is_rated then
      v_expected_w := 1.0 / (1.0 + power(10.0, (v_black.rating - v_white.rating)::numeric / 400.0));
      v_score_w := case
        when p_result = '1-0' then 1.0
        when p_result = '0-1' then 0.0
        else 0.5
      end;
      v_delta_w := round(v_k * (v_score_w - v_expected_w));
      v_delta_b := -v_delta_w;
    end if;

    v_new_w := greatest(100, v_white.rating + v_delta_w);
    v_new_b := greatest(100, v_black.rating + v_delta_b);

    update public.profiles
    set rating = v_new_w,
        peak_rating = greatest(peak_rating, v_new_w),
        games_played = games_played + 1,
        wins = wins + case when p_result = '1-0' then 1 else 0 end,
        losses = losses + case when p_result = '0-1' then 1 else 0 end,
        draws = draws + case when p_result = '1/2-1/2' then 1 else 0 end
    where id = v_white.id;

    update public.profiles
    set rating = v_new_b,
        peak_rating = greatest(peak_rating, v_new_b),
        games_played = games_played + 1,
        wins = wins + case when p_result = '0-1' then 1 else 0 end,
        losses = losses + case when p_result = '1-0' then 1 else 0 end,
        draws = draws + case when p_result = '1/2-1/2' then 1 else 0 end
    where id = v_black.id;

    if v_game.is_rated then
      insert into public.rating_history (user_id, game_id, rating_before, rating_after, delta)
      values
        (v_white.id, p_game_id, v_white.rating, v_new_w, v_new_w - v_white.rating),
        (v_black.id, p_game_id, v_black.rating, v_new_b, v_new_b - v_black.rating);
    end if;

    -- Unlock first_game & first_win achievements automatically
    select id into v_ach_id from public.achievements where code = 'first_game';
    if v_ach_id is not null then
      insert into public.user_achievements (user_id, achievement_id)
      values (v_white.id, v_ach_id), (v_black.id, v_ach_id)
      on conflict do nothing;
    end if;

    if p_winner_id is not null then
      select id into v_ach_id from public.achievements where code = 'first_victory';
      if v_ach_id is not null then
        insert into public.user_achievements (user_id, achievement_id)
        values (p_winner_id, v_ach_id)
        on conflict do nothing;
      end if;
    end if;
  end if;

  update public.games
  set status = 'completed',
      result = p_result,
      termination = p_termination,
      winner_id = p_winner_id,
      white_rating_after = coalesce(v_new_w, white_rating_before),
      black_rating_after = coalesce(v_new_b, black_rating_before)
  where id = p_game_id
  returning * into v_game;

  return v_game;
end;
$$;

-- Tournament registration RPC
create or replace function public.register_for_tournament(p_tournament_id uuid)
returns public.tournament_participants
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles;
  v_t public.tournaments;
  v_count integer;
  v_part public.tournament_participants;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.is_banned then
    raise exception 'Active profile required';
  end if;

  select * into v_t from public.tournaments where id = p_tournament_id for update;
  if not found then
    raise exception 'Tournament not found';
  end if;

  if v_t.status <> 'registration_open' then
    raise exception 'Registration is not open for this tournament';
  end if;

  if v_profile.rating < v_t.min_rating then
    raise exception 'Minimum rating of % required', v_t.min_rating;
  end if;

  select count(*) into v_count
  from public.tournament_participants
  where tournament_id = p_tournament_id and status <> 'withdrawn';

  if v_count >= v_t.max_participants then
    raise exception 'Tournament is full';
  end if;

  insert into public.tournament_participants (tournament_id, user_id, status)
  values (p_tournament_id, v_uid, 'registered')
  on conflict (tournament_id, user_id) do update set status = 'registered', joined_at = now()
  returning * into v_part;

  insert into public.notifications (user_id, type, title, message, link)
  values (
    v_uid,
    'tournament',
    'Tournament Registration Confirmed',
    'You are registered for ' || v_t.title || '.',
    '/tournaments/' || v_t.id::text
  );

  return v_part;
end;
$$;

create or replace function public.withdraw_from_tournament(p_tournament_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.tournament_participants
  set status = 'withdrawn'
  where tournament_id = p_tournament_id and user_id = auth.uid();
end;
$$;

-- Admin user management RPC
create or replace function public.admin_update_user_status(
  p_target_user_id uuid,
  p_role text default null,
  p_is_banned boolean default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated public.profiles;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admin privileges required';
  end if;

  update public.profiles
  set role = coalesce(p_role, role),
      is_banned = coalesce(p_is_banned, is_banned)
  where id = p_target_user_id
  returning * into v_updated;

  return v_updated;
end;
$$;

-- Public platform statistics RPC
create or replace function public.get_platform_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_players', (select count(*) from public.profiles),
    'total_games', (select count(*) from public.games where status = 'completed'),
    'active_games', (select count(*) from public.games where status = 'active'),
    'active_tournaments', (select count(*) from public.tournaments where status in ('registration_open', 'in_progress')),
    'total_moves', (select count(*) from public.moves)
  );
$$;

-- ============================================================================
-- 10. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.moves enable row level security;
alter table public.rating_history enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_participants enable row level security;
alter table public.tournament_matches enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;
alter table public.matchmaking_queue enable row level security;

-- PROFILES
create policy "Profiles are publicly viewable"
  on public.profiles for select using (true);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

create policy "Users can update own profile or admin"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin(auth.uid()))
  with check (auth.uid() = id or public.is_admin(auth.uid()));

-- GAMES
create policy "Games are publicly viewable"
  on public.games for select using (true);

create policy "Authenticated users can create computer or local games"
  on public.games for insert
  with check (
    auth.uid() is not null
    and (white_id = auth.uid() or black_id = auth.uid())
  );

create policy "Players or admins can update game draw offer"
  on public.games for update
  using (auth.uid() = white_id or auth.uid() = black_id or public.is_admin_or_mod(auth.uid()));

-- MOVES
create policy "Moves are publicly viewable"
  on public.moves for select using (true);

create policy "Players can insert moves for own active games"
  on public.moves for insert
  with check (
    auth.uid() = player_id
    and exists (
      select 1 from public.games g
      where g.id = game_id
        and (g.white_id = auth.uid() or g.black_id = auth.uid())
    )
  );

-- RATING HISTORY
create policy "Rating history is publicly viewable"
  on public.rating_history for select using (true);

-- TOURNAMENTS
create policy "Tournaments are publicly viewable"
  on public.tournaments for select using (true);

create policy "Admins and moderators can manage tournaments"
  on public.tournaments for all
  using (public.is_admin_or_mod(auth.uid()))
  with check (public.is_admin_or_mod(auth.uid()));

-- TOURNAMENT PARTICIPANTS
create policy "Tournament participants are publicly viewable"
  on public.tournament_participants for select using (true);

create policy "Users can update own withdrawal or admin"
  on public.tournament_participants for update
  using (auth.uid() = user_id or public.is_admin_or_mod(auth.uid()));

-- TOURNAMENT MATCHES
create policy "Tournament matches are publicly viewable"
  on public.tournament_matches for select using (true);

create policy "Admins and mods can manage tournament matches"
  on public.tournament_matches for all
  using (public.is_admin_or_mod(auth.uid()))
  with check (public.is_admin_or_mod(auth.uid()));

-- ACHIEVEMENTS
create policy "Achievements are publicly viewable"
  on public.achievements for select using (true);

create policy "User achievements are publicly viewable"
  on public.user_achievements for select using (true);

-- NOTIFICATIONS
create policy "Users can view own notifications"
  on public.notifications for select using (auth.uid() = user_id);

create policy "Users can mark own notifications read"
  on public.notifications for update using (auth.uid() = user_id);

-- REPORTS
create policy "Users can create reports"
  on public.reports for insert with check (auth.uid() = reporter_id);

create policy "Reporters and admins can view reports"
  on public.reports for select
  using (auth.uid() = reporter_id or public.is_admin_or_mod(auth.uid()));

create policy "Admins and moderators can update reports"
  on public.reports for update
  using (public.is_admin_or_mod(auth.uid()));

-- MATCHMAKING QUEUE
create policy "Users can view own matchmaking entry"
  on public.matchmaking_queue for select using (auth.uid() = user_id);

create policy "Users can manage own matchmaking entry"
  on public.matchmaking_queue for delete using (auth.uid() = user_id);

-- ============================================================================
-- 11. REALTIME PUBLICATION
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'games'
  ) then
    alter publication supabase_realtime add table public.games;
  end if;

  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'moves'
  ) then
    alter publication supabase_realtime add table public.moves;
  end if;

  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'matchmaking_queue'
  ) then
    alter publication supabase_realtime add table public.matchmaking_queue;
  end if;

  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'tournament_participants'
  ) then
    alter publication supabase_realtime add table public.tournament_participants;
  end if;
end $$;
