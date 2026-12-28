-- Nami private per-user tracking data. Apply with Supabase CLI or SQL editor.
create table if not exists public.anime_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id integer not null,
  episode_number integer not null check (episode_number > 0),
  position_seconds integer not null default 0 check (position_seconds >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id, episode_number)
);
create table if not exists public.anime_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id integer not null,
  status text not null default 'PLANNING' check (status in ('PLANNING','CURRENT','COMPLETED','PAUSED','DROPPED','REPEATING')),
  created_at timestamptz not null default now(),
  primary key (user_id, media_id)
);
create table if not exists public.anime_notes (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id integer not null,
  episode_number integer not null default 0 check (episode_number >= 0),
  body text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id, episode_number)
);
create table if not exists public.anime_ratings (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id integer not null,
  rating smallint not null check (rating between 1 and 5),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_id)
);
create table if not exists public.anime_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  media_id integer not null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists anime_comments_media_created on public.anime_comments(media_id, created_at desc);

alter table public.anime_progress enable row level security;
alter table public.anime_bookmarks enable row level security;
alter table public.anime_notes enable row level security;
alter table public.anime_ratings enable row level security;
alter table public.anime_comments enable row level security;

create policy "users manage own progress" on public.anime_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users manage own bookmarks" on public.anime_bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users manage own notes" on public.anime_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users manage own ratings" on public.anime_ratings for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "comments readable by everyone" on public.anime_comments for select using (true);
create policy "users create own comments" on public.anime_comments for insert with check (auth.uid() = user_id);
create policy "users edit own comments" on public.anime_comments for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users delete own comments" on public.anime_comments for delete using (auth.uid() = user_id);
