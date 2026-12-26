-- Run once in Supabase SQL Editor (atau lewat workflow "Supabase setup"), setelah 20261011_games.sql.
-- Menambahkan Lumbung Kota Tirta ke katalog /games, di urutan paling bawah.
-- Aman diulang: kalau slug sudah ada, isinya (termasuk perubahan dari admin) tidak disentuh.
insert into public.games (slug, title, stack, description, image, play_url, official_url, official_label, is_published, position)
select
  'lumbung',
  'Lumbung Kota Tirta',
  'HTML · CSS · JavaScript',
  'A Robin Hood hacking simulation in Indonesian. Use a simulated nmap, msfconsole, john, ssh and mysql to break into fictional banks, companies and cartels, then share the money with a riverside village that changes as you help it. Everything in the game is fictional. Like Hacknet or Uplink.',
  '/work/lumbung.jpg',
  'https://khincreator.com/games/lumbung',
  'https://khincreator.com/games/lumbung',
  'Full page',
  true,
  coalesce((select max(position) from public.games), -1) + 1
on conflict (slug) do nothing;
