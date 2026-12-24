-- Run once in Supabase SQL Editor (atau lewat workflow "Supabase setup"), setelah 20261011_games.sql.
-- Menambahkan Hello World Front End ke katalog /games, di urutan paling bawah.
-- Aman diulang: kalau slug sudah ada, isinya (termasuk perubahan dari admin) tidak disentuh.
insert into public.games (slug, title, stack, description, image, play_url, official_url, official_label, is_published, position)
select
  'hello-world-front-end',
  'Hello World Front End',
  'HTML · CSS · JavaScript',
  'A pixel art life sim about a frontend intern in a tiny rented room. Manage energy, money and mood, then ship real tickets with a simulated Terminal, Git, VS Code and GitHub. In Indonesian.',
  '/work/hello-world-front-end.jpg',
  'https://khincreator.com/games/hello-world-front-end',
  'https://khincreator.com/games/hello-world-front-end',
  'Full page',
  true,
  coalesce((select max(position) from public.games), -1) + 1
on conflict (slug) do nothing;
