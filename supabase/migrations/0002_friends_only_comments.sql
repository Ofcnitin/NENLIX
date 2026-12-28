drop policy if exists "comments readable by everyone" on public.anime_comments;
create policy "comments readable by signed in users" on public.anime_comments for select to authenticated using (true);
