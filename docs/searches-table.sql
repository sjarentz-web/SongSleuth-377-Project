-- run this once in the Supabase SQL editor
-- creates the table that saves identified songs (no audio is stored)

create table searches (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  title text not null,
  artist text not null,
  album text,
  release_date text,
  label text,
  song_link text,
  spotify_url text,
  apple_music_url text,
  deezer_url text,
  audio_hash text
);

-- lets the server look up a file it has already identified
create index searches_audio_hash_idx on searches (audio_hash);

-- supabase turns on row level security, these let the app read and add rows
alter table searches enable row level security;
create policy "Anyone can read searches" on searches for select using (true);
create policy "Anyone can add searches" on searches for insert with check (true);
