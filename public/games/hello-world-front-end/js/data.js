/* Semua isi cerita, tiket, soal, dan barang. Ubah di sini kalau mau menambah konten. */
function $(i) { return document.getElementById(i); }
const REPO0 = {
'index.html': `<!DOCTYPE html>
<html lang="id">
<head>
  <title>Warung Bu Tini</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="atas">
    <strong class="logo">Warung Bu Tini</strong>
    <nav>
      <a href="#menu">Menu</a>
      <a href="#pesan">Keranjnag</a>
    </nav>
  </header>

  <section class="hero">
    <h1>Selamat datang di website kami</h1>
    <p class="tagline">Masakan rumahan, diantar hangat sampai kantor.</p>
    <button class="tombol">Pesan Sekarang</button>
  </section>

  <section class="menu" id="menu">
    <article class="kartu">
      <h3>Nasi Kuning</h3>
      <p>Rp15.000</p>
    </article>
    <article class="kartu">
      <h3>Ayam Gerpek</h3>
      <p>Rp18.000</p>
    </article>
    <article class="kartu">
      <h3>Sayur Asem</h3>
      <p>Rp10.000</p>
    </article>
  </section>

  <footer class="bawah">
    <p>Alamt: Jl. Melati No. 7</p>
    <p class="jam">Buka 07.00 - 20.00</p>
  </footer>
</body>
</html>
`,
'style.css': `body {
  margin: 0;
  font-family: sans-serif;
  color: #2b2320;
}

.atas {
  display: flex;
  justify-content: space-between;
  padding: 12px 18px;
  background: #fff3d6;
}

.atas a {
  margin-left: 14px;
  color: #2b2320;
}

.hero {
  padding: 34px 18px;
  text-align: center;
  background: #ffd98a;
}

.tombol {
  background: #999999;
  color: #333333;
  padding: 10px 14px;
  border-radius: 4px;
  border: 0;
}

.menu {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 18px;
}

.kartu {
  flex: 1 1 110px;
  padding: 12px;
  background: #ffffff;
  border: 1px solid #e8d9b8;
}

.bawah {
  padding: 14px 18px;
  background: #5b3a1e;
  color: #ffffff;
}
`,
'package.json': `{
  "name": "warung-web",
  "scripts": {
    "dev": "vite --port 3000"
  }
}
`,
'README.md': `# warung-web

Website Warung Bu Tini, dikerjakan tim Loopwork Indonesia.

Aturan main:
1. Jangan commit langsung ke main.
2. Satu tiket, satu branch, satu PR.
3. Pesan commit harus menjelaskan isinya.
`};

const rgbOf = h => { h = h.replace('#', ''); return `rgb(${[0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)).join(', ')})`; };
const htmlOf = f => new DOMParser().parseFromString(f['index.html'] || '', 'text/html');
const txt = (d, s) => { const e = d.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
function cssOf(f, sel, prop) {
  try {
    const s = new CSSStyleSheet(); s.replaceSync(f['style.css'] || '');
    let v = ''; for (const r of s.cssRules) if (r.selectorText && r.selectorText.split(',').map(x => x.trim()).includes(sel)) v = r.style.getPropertyValue(prop) || v;
    return v.trim();
  } catch (e) { return ''; }
}
/* Pemeriksaan dasar: halaman tidak boleh rusak. */
function sane(f) {
  const p = [], d = htmlOf(f), all = Object.values(f).join('\n');
  if (/^(<{7}|={7}|>{7})/m.test(all)) p.push('Masih ada tanda konflik (<<<<<<<, =======, >>>>>>>) di file. Hapus semua tandanya, sisakan kode yang dipakai.');
  if (!d.querySelector('.hero h1') || !d.querySelector('.hero .tombol')) p.push('Bagian hero jadi rusak: h1 atau tombolnya hilang.');
  if (d.querySelectorAll('.kartu').length < 3) p.push('Kartu menu ada yang hilang. Cek tag <article> kamu.');
  const c = f['style.css'] || ''; if ((c.match(/{/g) || []).length !== (c.match(/}/g) || []).length) p.push('Kurung kurawal di style.css tidak seimbang.');
  return p;
}
const T = (id, min, title, tag, desc, slug, check, extra) => ({ id, min, title, tag, desc, slug, check: f => [...sane(f), ...check(f, htmlOf(f))], ...extra });

const TICKETS = [
  { id: 'LW-101', min: 0, title: 'Siapkan proyek warung-web di laptopmu', tag: 'Setup', setup: true, desc: 'Hari pertama belum disuruh ngoding. Kenalan dulu sama Terminal: masuk folder, clone repo dari GitHub, lalu jalankan situsnya di laptopmu sendiri.' },
  T('LW-102', 0, 'Ganti judul di halaman depan', 'HTML', 'Bu Tini bilang judulnya terlalu kaku. Di <code>index.html</code>, ganti isi <code>&lt;h1&gt;</code> menjadi <b>Nasi hangat, siap antar</b>.', 'fix/judul-hero',
    (f, d) => txt(d, '.hero h1') === 'Nasi hangat, siap antar' ? [] : [`Judul h1 sekarang terbaca "${txt(d, '.hero h1')}". Seharusnya persis: Nasi hangat, siap antar`]),
  T('LW-103', 1, 'Tombol pesan kelihatan seperti mati', 'CSS', 'Tombol abu-abu disangka tidak bisa dipencet. Di <code>style.css</code> bagian <code>.tombol</code>, ganti <code>background</code> jadi <b>#C8442B</b> dan <code>color</code> jadi <b>#FFFFFF</b>.', 'fix/warna-tombol',
    f => [cssOf(f, '.tombol', 'background-color') === rgbOf('#C8442B') ? 0 : 'Warna background .tombol belum #C8442B.', cssOf(f, '.tombol', 'color') === 'rgb(255, 255, 255)' || cssOf(f, '.tombol', 'color') === 'white' ? 0 : 'Warna teks .tombol belum putih, jadi susah dibaca di atas merah.'].filter(Boolean)),
  T('LW-104', 2, 'Buru tiga typo sebelum klien lihat', 'HTML', 'Ada tiga salah ketik di <code>index.html</code>: satu di navigasi, satu di kartu menu, satu di footer. Temukan dan betulkan semuanya dalam satu PR.', 'fix/typo',
    (f, d) => [/Keranjang/.test(txt(d, 'nav')) ? 0 : 'Typo di navigasi belum beres.', /Ayam Geprek/.test(txt(d, '.menu')) ? 0 : 'Nama ayam di kartu menu masih salah tulis.', /Alamat:/.test(txt(d, '.bawah')) ? 0 : 'Tulisan alamat di footer masih kurang huruf.'].filter(Boolean)),
  T('LW-105', 3, 'Tambah kartu menu Soto Banjar', 'HTML', 'Menu baru! Tambahkan satu <code>&lt;article class="kartu"&gt;</code> di dalam <code>.menu</code>, isinya <code>&lt;h3&gt;</code> <b>Soto Banjar</b> dan <code>&lt;p&gt;</code> <b>Rp22.000</b>. Contek struktur kartu yang sudah ada.', 'feat/menu-soto',
    (f, d) => { const k = [...d.querySelectorAll('.menu > .kartu')], s = k.find(e => txt(e, 'h3') === 'Soto Banjar'); return !s ? ['Belum ada kartu dengan h3 "Soto Banjar" langsung di dalam .menu.'] : [txt(s, 'p') === 'Rp22.000' ? 0 : 'Harga Soto Banjar harusnya Rp22.000.', k.length >= 4 ? 0 : 'Jumlah kartu harusnya jadi empat.'].filter(Boolean); }),
  T('LW-106', 4, 'Tombol "lebih pop, tapi tetap elegan"', 'Klien', '', 'feat/tombol-pop',
    f => { const s = S.spec; if (!s) return ['Meeting dengan Bu Tini belum selesai, jadi angkanya belum ada.']; const pad = ['padding-top', 'padding-right'].map(p => cssOf(f, '.tombol', p)).join(' ');
      return [cssOf(f, '.tombol', 'background-color') === rgbOf(s.bg) ? 0 : `Background .tombol harusnya ${s.bg} sesuai kesepakatan.`, cssOf(f, '.tombol', 'color') === rgbOf(s.fg) ? 0 : `Warna teks .tombol harusnya ${s.fg}.`, pad === s.pad ? 0 : `Padding .tombol harusnya ${s.pad}. Sekarang ${pad || 'kosong'}.`, cssOf(f, '.tombol', 'border-top-left-radius') === s.rad ? 0 : `Border-radius .tombol harusnya ${s.rad}.`].filter(Boolean); }, { client: true, conflict: true })
];

/* Tiket harian setelah kontrak: dibuat dari pola, angkanya acak. */
function dailyTicket(n, seed) {
  const id = 'LW-' + (107 + n), r = k => Math.floor(Math.abs(Math.sin(seed * 9.7 + k * 3.1)) * 1000);
  const kind = n % 4;
  if (kind === 0) { const nm = ['Nasi Kuning', 'Ayam Geprek', 'Sayur Asem', 'Soto Banjar'][r(1) % 4], h = `Rp${11 + r(2) % 18}.500`;
    return { id, kind: 'harga', title: `Harga ${nm} berubah`, desc: `Ubah harga <b>${nm}</b> di kartu menu menjadi <b>${h}</b>.`, a: nm, b: h, slug: 'fix/harga-menu', tag: 'HTML' }; }
  if (kind === 1) { const t = ['Dimasak subuh, sampai sebelum lapar.', 'Bumbu rumah, porsi kantor.', 'Pesan jam sepuluh, makan jam dua belas.'][r(3) % 3];
    return { id, kind: 'tagline', title: 'Tagline minggu ini', desc: `Ganti teks <code>.tagline</code> menjadi <b>${t}</b>`, a: t, slug: 'fix/tagline', tag: 'HTML' }; }
  if (kind === 2) { const c = ['#FFE08A', '#F7C1B0', '#BFE3C0', '#FFD0DC'][r(4) % 4], s = ['.hero', '.atas'][r(5) % 2];
    return { id, kind: 'warna', title: `Warna latar ${s}`, desc: `Di <code>style.css</code>, ganti <code>background</code> pada <code>${s}</code> menjadi <b>${c}</b>.`, a: s, b: c, slug: 'fix/warna-latar', tag: 'CSS' }; }
  const j = `Buka 0${6 + r(6) % 3}.00 - ${19 + r(7) % 4}.30`;
  return { id, kind: 'jam', title: 'Jam buka berubah', desc: `Ganti teks <code>.jam</code> di footer menjadi <b>${j}</b>.`, a: j, slug: 'fix/jam-buka', tag: 'HTML' };
}
function dailyCheck(t, f) {
  const d = htmlOf(f), p = sane(f);
  if (t.kind === 'harga') { const k = [...d.querySelectorAll('.kartu')].find(e => txt(e, 'h3') === t.a); if (!k || txt(k, 'p') !== t.b) p.push(`Harga ${t.a} belum ${t.b}.`); }
  if (t.kind === 'tagline' && txt(d, '.tagline') !== t.a) p.push('Tagline belum persis sama dengan tiket.');
  if (t.kind === 'warna' && cssOf(f, t.a, 'background-color') !== rgbOf(t.b)) p.push(`Background ${t.a} belum ${t.b}.`);
  if (t.kind === 'jam' && txt(d, '.jam') !== t.a) p.push('Jam buka belum persis sama dengan tiket.');
  return p;
}

const LOOKS = [
  { nm: 'Rambut pendek', skin: '#d99a6c', hair: '#2a1c1a', style: 'short' },
  { nm: 'Rambut panjang', skin: '#e3aa7d', hair: '#3a2320', style: 'long' },
  { nm: 'Hijab', skin: '#e0a679', hair: '#e8435a', style: 'hijab' },
  { nm: 'Keriting', skin: '#b87748', hair: '#1f1614', style: 'curly' }
];
const OUTFITS = {
  kaos: { nm: 'Kaos polos', shirt: '#f4c430', pants: '#3c5a86', rapi: 0 },
  kemeja: { nm: 'Kemeja rapi', shirt: '#dff1f4', pants: '#33364a', rapi: 1, price: 145000 },
  batik: { nm: 'Batik Kaltim', shirt: '#8e2f4a', pants: '#2d2a33', rapi: 2, price: 260000 },
  hoodie: { nm: 'Hoodie distro', shirt: '#3f8f6b', pants: '#4b4452', rapi: 0, price: 175000, mood: 10 }
};
const NPCS = {
  sarah: { nm: 'Sarah', job: 'Engineering Manager', skin: '#f0c19a', hair: '#7a3b1f', style: 'long', shirt: '#2f6f8f', pants: '#2b2d3c' },
  marcus: { nm: 'Marcus', job: 'Senior Frontend', skin: '#8a5636', hair: '#191212', style: 'short', shirt: '#e8874a', pants: '#3a3f55', glasses: 1 },
  diego: { nm: 'Diego', job: 'Backend', skin: '#d39a6a', hair: '#2b1b15', style: 'curly', shirt: '#5a4a86', pants: '#30323f', beard: 1 },
  priya: { nm: 'Priya', job: 'Product Designer', skin: '#b87a50', hair: '#1d1318', style: 'bun', shirt: '#e8435a', pants: '#f0e3cf' },
  ratna: { nm: 'Bu Ratna', job: 'HR & Finance', skin: '#dda578', hair: '#2f8f83', style: 'hijab', shirt: '#cfe6de', pants: '#4a5a62' },
  tini: { nm: 'Bu Tini', job: 'Klien, pemilik warung', skin: '#c98d5e', hair: '#d8a02a', style: 'hijab', shirt: '#8e2f4a', pants: '#53303c' },
  bukos: { nm: 'Bu Kos', job: 'Pemilik kos', skin: '#cf955f', hair: '#8b8590', style: 'bun', shirt: '#ef8fa0', pants: '#6a4d72' },
  hp: { nm: 'Ponsel', job: '' }, kamu: { nm: 'Kamu', job: '' }, polisi: { nm: 'Petugas Siber', job: 'Kepolisian', skin: '#c98b5e', hair: '#17110f', style: 'short', shirt: '#4a5f86', pants: '#1d1c22', style2: 0, top: 'kemeja', hat: 'topi', hatc: '#1d2a4a', beard: 'kumis' }, teman: { nm: 'Reza', job: 'Teman SMK', skin: '#c88a5a', hair: '#211715', style: 'short', shirt: '#4c9a5f', pants: '#333a55' }
};

const SHOPS = {
  warteg: { nm: 'Warteg Bahari Jaya', sub: 'Tunjuk lauknya, duduk, makan.', items: [
    { id: 'telur', nm: 'Nasi telur + sayur', price: 12000, fx: { energy: 28 }, min: 20, note: 'Energy +28' },
    { id: 'ayam', nm: 'Nasi ayam + orek tempe', price: 19000, fx: { energy: 42, mood: 6 }, min: 25, note: 'Energy +42, Mood +6' },
    { id: 'esteh', nm: 'Es teh manis', price: 4000, fx: { mood: 4, energy: 4 }, min: 5, note: 'Mood +4, Energy +4' }] },
  kafe: { nm: 'Kafe Sudut', sub: 'Kopi enak, colokan rebutan.', items: [
    { id: 'kopi', nm: 'Kopi susu gula aren', price: 22000, fx: { focus: 32, mood: 5 }, min: 15, note: 'Focus +32, Mood +5' },
    { id: 'roti', nm: 'Roti bakar', price: 17000, fx: { energy: 18, mood: 8 }, min: 15, note: 'Energy +18, Mood +8' },
    { id: 'nongkrong', nm: 'Nongkrong sejam', price: 15000, fx: { mood: 24 }, min: 60, note: 'Mood +24, makan waktu 1 jam' }] },
  elektronik: { nm: 'Toko Elektronik Sinar', sub: 'Baru dan bekas. Garansi toko tujuh hari.', items: [
    { id: 'mouse', nm: 'Mouse wireless', price: 95000, own: 1, note: 'Focus turun 10% lebih pelan saat ngoding' },
    { id: 'keyboard', nm: 'Keyboard mekanik', price: 320000, own: 1, note: 'Focus turun 20% lebih pelan, bunyinya enak' },
    { id: 'headset', nm: 'Headset noise cancelling', price: 380000, own: 1, note: 'Kos berisik tidak lagi menggerus Focus' },
    { id: 'ram', nm: 'Upgrade RAM 16GB', price: 450000, own: 1, note: 'Laptop pribadi: perintah dua kali lebih cepat' },
    { id: 'monitor', nm: 'Monitor 24 inci bekas', price: 850000, own: 1, note: 'Dua jendela berdampingan di layar laptop' },
    { id: 'kursi', nm: 'Kursi ergonomis', price: 1100000, own: 1, note: 'Focus pagi +10' },
    { id: 'macbook', nm: 'MacBook Air M1 bekas', price: 6900000, own: 1, note: 'Semua perintah hampir tanpa tunggu' }] },
  distro: { nm: 'Distro & Butik Melati', sub: 'Outfit ikut dinilai saat ketemu klien.', items: [
    { id: 'kemeja', nm: 'Kemeja rapi', price: 145000, wear: 1, note: 'Klien senang' },
    { id: 'batik', nm: 'Batik Kaltim', price: 260000, wear: 1, note: 'Klien terkesan' },
    { id: 'hoodie', nm: 'Hoodie distro', price: 175000, wear: 1, note: 'Mood pagi +10, kurang cocok buat meeting' },
    { id: 'tanaman', nm: 'Tanaman meja', price: 40000, own: 1, note: 'Dekor meja kantor, Focus pagi +4' },
    { id: 'figurine', nm: 'Figurine robot kecil', price: 75000, own: 1, note: 'Dekor meja kantor, Mood pagi +5' },
    { id: 'poster', nm: 'Poster kamar', price: 30000, own: 1, note: 'Dekor kos, Mood pagi +4' }] },
  gym: { nm: 'Gym Otot Kampung', sub: 'Barbelnya cor semen, semangatnya asli.', items: [
    { id: 'latihan', nm: 'Latihan 45 menit', price: 15000, fx: { energy: -14, mood: 16, focus: 14 }, min: 45, note: 'Energy -14, Mood +16, Focus +14' },
    { id: 'bulanan', nm: 'Member bulanan', price: 120000, own: 1, note: 'Tidur memulihkan lebih banyak Energy' }] },
  bengkel: { nm: 'Bengkel Pak Jaya', sub: 'Jual motor bekas, isi bensin eceran.', items: [
    { id: 'motor', nm: 'Motor bebek bekas', price: 3800000, own: 1, note: 'Berangkat sendiri: cepat dan murah' },
    { id: 'bensin', nm: 'Bensin eceran 2 botol', price: 24000, fuel: 4, need: 'motor', note: 'Cukup buat 4 perjalanan' }] }
};

const QUIZ = [
  { k: 'git', q: 'Kamu baru mau mulai tiket baru. Perintah apa yang dijalankan sebelum mengubah kode?', o: ['git checkout -b fix/nama-tiket', 'git push origin main', 'git commit -m "mulai"'], a: 0, w: 'Bikin branch dulu, supaya main tetap bersih.' },
  { k: 'git', q: 'Apa yang dilakukan git add?', o: ['Mengirim file ke GitHub', 'Memilih perubahan yang akan masuk commit berikutnya', 'Membuat file baru'], a: 1, w: 'git add memindahkan perubahan ke staging area.' },
  { k: 'git', q: 'Pesan commit mana yang paling menolong temanmu tiga bulan lagi?', o: ['update', 'fix banget sumpah', 'Betulkan typo alamat di footer'], a: 2, w: 'Pesan yang baik menjelaskan apa yang berubah.' },
  { k: 'git', q: 'git status bilang "nothing to commit, working tree clean". Artinya?', o: ['Semua perubahan sudah tersimpan di commit', 'Repo kosong', 'Perubahan sudah di-review'], a: 0, w: 'Tidak ada perubahan yang belum di-commit.' },
  { k: 'git', q: 'Beda git pull dan git push?', o: ['Sama saja', 'pull mengambil dari remote, push mengirim ke remote', 'pull untuk main, push untuk branch'], a: 1, w: 'Pull = tarik, push = dorong.' },
  { k: 'git', q: 'Tanda <<<<<<< muncul di file kamu. Itu apa?', o: ['File rusak', 'Tag HTML baru', 'Konflik: dua orang mengubah baris yang sama'], a: 2, w: 'Pilih kode yang benar, hapus tandanya, lalu add dan commit.' },
  { k: 'html', q: 'Tag mana yang tepat untuk judul utama halaman?', o: ['<h1>', '<title>', '<big>'], a: 0, w: '<title> untuk tab browser, <h1> untuk judul di halaman.' },
  { k: 'html', q: 'Pembaca layar tidak bisa "melihat" foto nasi kuning. Apa yang kurang?', code: '<img src="nasi.jpg">', o: ['width', 'alt="Nasi kuning"', 'class="foto"'], a: 1, w: 'alt menjelaskan gambar untuk yang tidak bisa melihatnya.' },
  { k: 'html', q: 'Kenapa kartu ini berantakan?', code: '<article>\n  <h3>Soto<h3>\n</article>', o: ['h3 tidak ditutup dengan </h3>', 'article tidak boleh berisi h3', 'Kurang class'], a: 0, w: 'Tag penutup butuh garis miring.' },
  { k: 'html', q: 'Elemen yang benar untuk sesuatu yang dipencet dan menjalankan aksi?', o: ['<div>', '<span>', '<button>'], a: 2, w: 'button bisa difokus dan dipencet lewat keyboard tanpa kerja tambahan.' },
  { k: 'html', q: 'Label mana yang tersambung ke input-nya?', o: ['<label>Nama</label><input id="n">', '<label for="n">Nama</label><input id="n">', '<p>Nama</p><input name="n">'], a: 1, w: 'for pada label harus sama dengan id pada input.' },
  { k: 'css', q: 'Mau tiga kartu berjajar dan turun baris kalau sempit. Pakai apa?', o: ['display: flex; flex-wrap: wrap;', 'float: center;', 'position: absolute;'], a: 0, w: 'Flex dengan wrap mengurus barisnya sendiri.' },
  { k: 'css', q: 'Jarak di dalam tombol, antara teks dan tepinya, diatur dengan?', o: ['margin', 'gap', 'padding'], a: 2, w: 'padding di dalam, margin di luar.' },
  { k: 'css', q: 'Teks tombol susah dibaca. Pasangan mana yang kontrasnya paling aman?', o: ['Abu #999 di atas putih', 'Putih di atas #8B1E1E', 'Kuning di atas putih'], a: 1, w: 'Terang di atas gelap pekat jauh lebih mudah dibaca.' },
  { k: 'css', q: 'Kenapa warnanya tidak berubah?', code: '.tombol {\n  background #C8442B;\n}', o: ['Titik dua setelah background hilang', 'Warna harus huruf kecil', 'Class tidak boleh dipakai'], a: 0, w: 'Bentuknya properti: nilai;' },
  { k: 'css', q: 'Aturan yang hanya berlaku di layar maksimal 600px?', o: ['@screen 600', '@media (max-width: 600px)', '@mobile'], a: 1, w: 'Media query adalah dasar responsive.' },
  { k: 'js', q: 'Klien lapor total belanja jadi "1500018000". Kenapa?', code: 'const total = "15000" + "18000";', o: ['Angkanya terlalu besar', 'Dua string digabung, bukan dijumlah', 'const tidak bisa dijumlah'], a: 1, w: 'Ubah dulu dengan Number() sebelum menjumlah.' },
  { k: 'js', q: 'Cara mengambil tombol dengan class tombol?', o: ["document.querySelector('.tombol')", "document.get('tombol')", "window.tombol()"], a: 0, w: 'querySelector memakai selector CSS yang sama.' },
  { k: 'js', q: 'Tombol tidak bereaksi. Apa yang salah?', code: "tombol.addEventListener('klik', pesan)", o: ['pesan harus pakai kurung', "Nama event-nya 'click'", 'Harus pakai onclick'], a: 1, w: "Event browser bernama 'click'." },
  { k: 'js', q: 'Hasil [18, 10, 15].filter(h => h > 12)?', o: ['[18, 15]', '[10]', '43'], a: 0, w: 'filter menyisakan yang lolos syarat.' },
  { k: 'aman', q: 'Kamu menemukan celah di situs orang. Langkah pertama yang benar?', o: ['Ambil sedikit data buat bukti', 'Cek program pelaporan resminya, lalu lapor', 'Unggah ke media sosial'], a: 1, w: 'Tanpa izin atau program resmi, menguji lebih jauh tetap melanggar hukum.' },
  { k: 'aman', q: 'Nama pengguna ditampilkan langsung sebagai HTML. Risikonya?', code: 'profil.innerHTML = nama', o: ['Halaman jadi lambat', 'Skrip titipan orang lain bisa ikut jalan', 'Warna tulisan berubah'], a: 1, w: 'Pakai textContent supaya nama tetap jadi teks biasa.' },
  { k: 'aman', q: 'Cara menyimpan kata sandi pengguna di server?', o: ['Teks biasa, biar mudah dicari', 'Dibalik urutan hurufnya', 'Di-hash dengan algoritma khusus kata sandi'], a: 2, w: 'Kalau datanya bocor, kata sandinya tidak ikut terbaca.' },
  { k: 'aman', q: 'Laporan celah yang baik berisi apa?', o: ['Langkah mengulang masalah dan dampaknya', 'Ancaman supaya cepat dibayar', 'Cukup tulisan "situsmu rentan"'], a: 0, w: 'Tim yang menerima harus bisa mengulang dan memperbaikinya.' },
  { k: 'js', q: 'fetch() mengembalikan apa?', o: ['Data langsung', 'String JSON', 'Promise'], a: 2, w: 'Tunggu dengan await atau .then().' }
];

const COMMUTE = [
  { id: 'reza', once: 1, q: ['teman', 'Eh, kamu! Lama nggak ketemu. Dengar-dengar sekarang magang di tempat IT ya? Toko sepatu omku butuh landing page kecil, malam-malam juga boleh.'], o: [
    ['Ambil. Lumayan buat bayar kos.', () => { S.offer = 240000; return 'Freelance dari Reza masuk ke laptop di kos. Bayaran Rp240.000.'; }],
    ['Nanti dulu, mau fokus magang.', () => { fx({ focus: 6 }); return 'Reza mengerti. Focus +6.'; }]] },
  { id: 'macet', not: 'motor', q: ['kamu', 'Macet total di depan pasar. Klakson bersahutan, dan kantor masih dua blok lagi.'], o: [
    ['Turun, jalan cepat', () => { fx({ energy: -9 }); return 'Keringetan, tapi waktu aman. Energy -9.'; }],
    ['Tunggu saja di dalam', () => { trip.min += 16; return 'Akhirnya jalan juga. Lebih lama 16 menit.'; }]] },
  { id: 'ibu', q: ['kamu', 'Belanjaan seorang ibu jatuh berhamburan. Tomat menggelinding ke mana-mana.'], o: [
    ['Bantu pungut', () => { trip.min += 6; fx({ mood: 12 }); return '"Semoga lancar kerjanya ya, Nak." Mood +12.'; }],
    ['Buru-buru, lanjut', () => { fx({ mood: -4 }); return 'Kepikiran sampai kantor. Mood -4.'; }]] },
  { id: 'ban', only: 'motor', q: ['kamu', 'Motor oleng. Ban belakang bocor kena paku.'], o: [
    ['Tambal ban, Rp15.000', () => { pay(15000); trip.min += 18; return 'Beres. Terlambat 18 menit dari rencana.'; }],
    ['Dorong pelan-pelan', () => { trip.min += 25; fx({ energy: -14 }); return 'Hemat uang, habis tenaga. Energy -14.'; }]] },
  { id: 'ngamen', not: 'motor', q: ['kamu', 'Pengamen naik. Suaranya ternyata bagus sekali.'], o: [
    ['Kasih Rp2.000', () => { pay(2000); fx({ mood: 9 }); return 'Hari terasa lebih ringan. Mood +9.'; }],
    ['Dengarkan sambil senyum', () => { fx({ mood: 4 }); return 'Mood +4.'; }]] },
  { id: 'duduk', not: 'motor', q: ['kamu', 'Dapat kursi dekat jendela. Masih ada waktu sebelum sampai.'], o: [
    ['Baca dokumentasi MDN di HP', () => { S.skill.html += 2; return 'Skill HTML +2.'; }],
    ['Merem sebentar', () => { fx({ energy: 8 }); return 'Energy +8.'; }]] }
];
const RAIN_EV = { id: 'hujan', q: ['kamu', 'Hujan deras turun tiba-tiba. Jalanan langsung jadi sungai kecil.'], o: [
  ['Neduh dulu', () => { trip.min += 14; return 'Neduh bareng orang-orang. Terlambat 14 menit.'; }],
  ['Terobos', () => { fx({ mood: -7, energy: -6 }); S.wet = S.day; return 'Basah kuyup. Mood -7, Energy -6.'; }]] };

/* Obrolan ringan, dipilih bergantian tiap hari. */
const CHAT = {
  sarah: ['Aku nggak butuh kamu cepat. Aku butuh kamu jujur kalau macet.', 'Di sini main itu suci. Semua lewat PR, termasuk punyaku.', 'Kalau standup, sebut satu hal yang selesai dan satu yang menghambat. Cukup.', 'Tim US suka orang yang bisa menulis jelas. Latihannya mulai dari pesan commit.'],
  marcus: ['Sebelum commit, biasakan git status. Dua detik yang menyelamatkan satu jam.', 'PR kecil itu sopan santun. Reviewer juga manusia.', 'Kalau error-nya panjang, baca baris pertama dan terakhir dulu.', 'Aku dulu pernah push ke main hari Jumat sore. Jangan tanya.'],
  diego: ['Frontend minta datanya "rapi". Rapi itu bentuknya apa, coba?', 'API-ku nggak error. Dia cuma menolak dengan sopan. 422.', 'Aku lagi pindah database. Kalau ada yang mati, itu fitur.', 'Kopi pantry hari ini kekuatannya level production.'],
  priya: ['Kalau klien bilang "lebih pop", tanya balik: pop seperti apa?', 'Kontras dulu, baru cantik. Tombol yang nggak kebaca itu cuma hiasan.', 'Jarak itu juga desain. Kasih tombolnya ruang napas.', 'Aku suka developer yang datang sebelum desainnya jadi, bukan sesudah.'],
  ratna: ['Uang saku masuk tanggal 25. Jangan habis tanggal 26 ya.', 'Jam masuk kita 09.00. Bukan 09.00 lebih macet.', 'Makan siang jangan dilewat. Saya hafal siapa yang suka lupa.', 'Tiga kali telat kena potongan lima puluh ribu. Saya nggak suka motongnya, jadi jangan.'],
  bukos: ['Air galon diisi sendiri ya, Nak.', 'Sewa tanggal satu. Ibu nggak galak kok, cuma ingatannya kuat.', 'Kalau mau pindah ke kamar AC, bilang Ibu.', 'Lampu dimatikan kalau berangkat. Token mahal.']
};

/* ---------- Kustomisasi ---------- */
const PAL = {
  skin: ['#ffdcc2', '#f3c6a0', '#e0a87c', '#c98b5e', '#a86b42', '#80492c', '#5a3220'], eye: ['#3b2216', '#6b4226', '#2f5f4a', '#3f6f9a', '#5a5a66', '#7a4a9a'],
  hcol: ['#17110f', '#3a241a', '#6b4226', '#a8672f', '#d9b26a', '#e9e4da', '#8a8a92', '#b3283e', '#d46a9a', '#6a4da8', '#2f5fa8', '#2f8f83'],
  kain: ['#f4c430', '#ef7a4a', '#d7324a', '#8e2f4a', '#ef8fa0', '#6a4d9a', '#2f5f9a', '#4aa3c8', '#1f7a70', '#5a8a4a', '#8a6a4a', '#f4f1ea', '#a9adb5', '#4a4b55', '#1d1c22'],
  cat: ['#8ec7b8', '#f0d9b8', '#e9b7a2', '#a9c4e4', '#cbb6dc', '#f2ece0', '#d98a6a', '#5f7f78', '#3f4a63', '#e9a1ae'], led: ['', '#ff4f8b', '#8a5cff', '#3fa9ff', '#35e0b0', '#ffb03a', '#ff4a3a']
};
const CUS = {
  Wajah: ['wajah', [['skin', 'Warna kulit', 'skin'], ['eye', 'Warna mata', 'eye'], ['glass', 'Kacamata', { '-': 'Tanpa', bulat: 'Bulat', kotak: 'Kotak', emas: 'Emas tipis', hitam: 'Hitam' }], ['beard', 'Kumis dan janggut', { '-': 'Bersih', tipis: 'Tipis', kumis: 'Kumis', janggut: 'Janggut', lebat: 'Lebat' }]]],
  Rambut: ['wajah', [['hair', 'Gaya', { cepak: 'Cepak', pendek: 'Pendek', belah: 'Belah samping', quiff: 'Jambul', undercut: 'Undercut', poni: 'Poni', keriting: 'Keriting', afro: 'Kribo', gondrong: 'Gondrong', bob: 'Bob', panjang: 'Panjang', kuncir: 'Kuncir', cepol: 'Cepol', kepang: 'Kepang dua', hijab: 'Hijab', pashmina: 'Pashmina' }], ['hcol', 'Warna rambut atau hijab', 'hcol+']]],
  Tubuh: ['badan', [['fem', 'Postur', { 0: 'Tegap', 1: 'Ramping' }], ['tinggi', 'Tinggi', { .93: 'Mungil', 1: 'Sedang', 1.07: 'Jangkung' }], ['build', 'Badan', { .92: 'Kurus', 1: 'Sedang', 1.13: 'Berisi' }]]],
  Pakaian: ['badan', [['top', 'Atasan', 'outfit'], ['topc', 'Warna atasan', 'kain'], ['sablon', 'Sablon kaos', { '-': 'Polos', '</>': '</>', '{ }': '{ }', 'git': 'git', ';': 'titik koma', '♥': 'hati', '★': 'bintang' }], ['bot', 'Bawahan', { jeans: 'Jeans', chino: 'Chino', cargo: 'Kargo', pendek: 'Celana pendek', rok: 'Rok panjang' }], ['botc', 'Warna bawahan', 'kain'], ['shoe', 'Sepatu', 'kain']]],
  Aksesori: ['badan', [['hat', 'Kepala', { '-': 'Tanpa', topi: 'Topi', topibalik: 'Topi terbalik', kupluk: 'Kupluk', bucket: 'Bucket', headphone: 'Headphone' }], ['hatc', 'Warna topi', 'kain'], ['bag', 'Tas', { '-': 'Tanpa', ransel: 'Ransel', selempang: 'Selempang' }], ['bagc', 'Warna tas', 'kain'], ['jam', 'Jam tangan', { 0: 'Tanpa', 1: 'Pakai' }]]]
};
const CUS0 = [
  { skin: '#e0a87c', hair: 'quiff', hcol: '#17110f', fem: 0 }, { skin: '#f3c6a0', hair: 'panjang', hcol: '#3a241a', fem: 1 }, { skin: '#e0a87c', hair: 'hijab', hcol: '#d7324a', fem: 1 }, { skin: '#a86b42', hair: 'keriting', hcol: '#17110f', fem: 0 }
].map(c => ({ eye: '#3b2216', glass: '-', beard: '-', tinggi: 1, build: 1, tc: {}, sablon: '</>', bot: c.hair === 'hijab' ? 'rok' : 'jeans', botc: c.hair === 'hijab' ? '#4a4b55' : '#2f5f9a', shoe: '#f4f1ea', hat: '-', hatc: '#d7324a', bag: 'ransel', bagc: '#1f7a70', jam: 1, ...c }));
Object.assign(OUTFITS, { varsity: { nm: 'Jaket varsity', shirt: '#8e2f4a', pants: '#33364a', rapi: 0, price: 290000, mood: 6 }, blazer: { nm: 'Blazer', shirt: '#33405a', pants: '#2b2d3c', rapi: 2, price: 420000 } });
SHOPS.distro.items.splice(3, 0, { id: 'varsity', nm: 'Jaket varsity', price: 290000, wear: 1, note: 'Keren dipakai ke kantor, warnanya bebas' }, { id: 'blazer', nm: 'Blazer', price: 420000, wear: 1, note: 'Klien terkesan, warnanya bebas' });
const DEKOR = {
  Kamar: ['kamar', [['cat', 'Cat dinding', 'cat'], ['lantai', 'Lantai', { tegel: 'Tegel kunci', kayu: 'Kayu', keramik: 'Marmer', teraso: 'Teraso', karpet: 'Karpet' }], ['sprei', 'Sprei', 'kain'], ['karpet', 'Karpet tengah', 'kain'], ['poster', 'Poster', { '-1': 'Kalender', 0: 'Hello, world', 1: 'Senja di laut', 2: 'Daun', 3: 'Kota neon' }]]],
  Barang: ['kamar', 'barang'],
  Motor: ['motor', [['motor', 'Cat motor', 'kain'], ['helm', 'Warna helm', 'kain']]],
  'Meja kantor': ['kamar', [['alas', 'Alas meja', 'kain']]]
};
const BARANG = [['led', 'Lampu LED strip', 85000, 'Warnanya bisa diganti'], ['lampu', 'Lampu berdiri', 60000, 'Cahaya hangat dekat kasur'], ['rak', 'Rak buku dinding', 120000, 'Lengkap dengan bukunya'], ['gitar', 'Gitar akustik', 230000, 'Tiga kunci sudah cukup'], ['tanaman', 'Tanaman besar', 65000, 'Oksigen tambahan'], ['dinding', 'Neon "ngoding dulu, yuk"', 110000, 'Menyala terus'], ['akuarium', 'Akuarium', 180000, 'Tiga ikan, tidak pernah protes'], ['lampumeja', 'Lampu meja kantor', 65000, 'Dipasang di meja kantormu'], ['foto', 'Bingkai foto Ibu', 20000, 'Dipasang di meja kantormu']];
