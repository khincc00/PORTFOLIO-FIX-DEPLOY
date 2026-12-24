/* Inti game: waktu, uang, perjalanan, dialog, dan alur cerita. */
let S = null, P = { x: 0, y: 0, dir: 0, fr: 0, ft: 0, pose: '' }, npcs = [], trip = null, busy = false, bg = {}, playing = false, near = null;
const cv = $('cv'), G = cv.getContext('2d'), KEY = 'hwfe-save-1', wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const rp = n => 'Rp' + Math.round(n).toLocaleString('id-ID'), clock = t => { t = Math.floor(t) % 1440; return String(t / 60 | 0).padStart(2, '0') + '.' + String(t % 60).padStart(2, '0'); };
const HR = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], BL = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const dt = d => new Date(2026, 9, 19 + d), dow = d => d % 7, work = d => dow(d) < 5, wdi = d => Math.floor(d / 7) * 5 + Math.min(dow(d), 5), dateLabel = d => `${HR[dow(d)]}, ${dt(d).getDate()} ${BL[dt(d).getMonth()]}`;
const KOS = [{ nm: 'Kamar standar', rent: 650000 }, { nm: 'Kamar AC', rent: 1150000 }, { nm: 'Apartemen studio', rent: 2900000 }];

function fresh(name) {
  S = { v: 1, name, cus: JSON.parse(JSON.stringify(draf)), deco: { own: {} }, day: 0, t: 390, money: 420000, energy: 85, focus: 78, mood: 70, skill: { git: 2, html: 6, css: 5, js: 2 }, rep: 50, indep: 60, late: 0, map: 'kos', px: 0, py: 0, inv: {}, kos: 0, outfit: 'kaos', outfits: ['kaos'], msgs: [], tk: null, daily: null, prs: [], old: [], done: [], clean: 0, freel: 0, offer: 0, flags: {}, today: {}, seen: [], cwd: '~', rain: 0, fuel: 0, spec: null, ledger: [], contract: 0, seed: Math.random() * 999 | 0, hours: 0, wet: -1, snd: 1, rig: {}, foto: [], skor: {}, b2: 0 };
  Git.init(REPO0); msg('sarah', 'Selamat datang di Loopwork! Kita ketemu di kantor sebelum jam 09.00. Naik dari halte depan kosmu.'); msg('bukos', 'Nak, sewanya Rp650.000 tiap tanggal satu ya. Selamat kerja hari pertama.');
}
function save() { if (!S || !playing) return; if (!trip) { S.px = P.x; S.py = P.y; } try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (!s || s.v !== 1) return null; s.rig ||= {}; s.foto ||= []; s.skor ||= {}; s.b2 ||= 0; if (!s.cus) s.cus = JSON.parse(JSON.stringify(CUS0[s.look || 0])); s.deco ||= { own: {} }; s.deco.own ||= {}; return s; } catch (e) { return null; } }

/* ---------- Angka ---------- */
const cl = v => Math.max(0, Math.min(100, v));
function fx(o) { for (const k in o) S[k] = cl(S[k] + o[k]); hud(); }
function rep(n) { S.rep = cl(S.rep + n); }
function pay(n, what) { S.money -= n; if (what) S.ledger.unshift([S.day, what, -n]); S.ledger.length = Math.min(S.ledger.length, 14); hud(); }
function earn(n, what) { S.money += n; S.ledger.unshift([S.day, what, n]); toast(`${what}. ${rp(n)} masuk.`); Snd.play('cash'); hud(); }
function toast(t, c = '') { const d = document.createElement('div'); d.className = c; d.textContent = t; $('toasts').append(d); if (c === 'bad') Snd.play('no'); if (c === 'msg') Snd.play('msg'); setTimeout(() => d.remove(), 5200); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }
function msg(who, text) { S.msgs.unshift({ who, text, day: S.day, t: S.t, new: 1 }); S.msgs.length = Math.min(S.msgs.length, 24); if (playing) toast(`${NPCS[who].nm} mengirim pesan`, 'msg'); hud(); }
const abs = () => S.day * 1440 + S.t;

function addMin(m, kind) {
  if (!S) return; S.t += m; fx({ energy: -m * .055, mood: -m * .012 });
  if (kind === 'kode') { S.hours += m / 60; const noisy = Lap.where === 'kos' && !S.inv.headset && !mewah(); if (S.inv.rgb && Lap.where === 'kos') S.mood = cl(S.mood + m * .03); fx({ focus: -m * .2 * (S.inv.mouse ? .9 : 1) * (S.inv.keyboard || S.inv.rgb ? .8 : 1) * (Lap.where === 'kos' ? 1 - rig('dingin') * .1 : 1) * (noisy ? 1.35 : 1) }); } else fx({ focus: -m * .02 });
  for (const k of ['energy', 'focus']) if (S[k] < 20 && S.flags['lo' + k] !== S.day) { S.flags['lo' + k] = S.day; toast(k === 'energy' ? 'Badan mulai lemas. Makan dulu, atau semua terasa lambat.' : 'Pikiran buyar. Kopi di pantry atau istirahat sebentar.', 'bad'); }
  hud(); Lap.tick();
  if (S.t >= 1440 && !trip) collapse();
}
let collapsing = false;
async function collapse() {
  if (collapsing) return; collapsing = true; if (Lap.on) Lap.close(); closeModal();
  if (S.map !== rumah()) { pay(24000, 'Ojol pulang tengah malam'); toast('Kamu ketiduran di luar. Satpam memesankan ojol.', 'bad'); } await sleep('begadang'); collapsing = false;
}

/* ---------- HUD ---------- */
function hud() {
  if (!S) return; $('hh').textContent = clock(S.t); $('dd').textContent = dateLabel(S.day); $('cash').textContent = rp(S.money); $('cash').style.color = S.money < 0 ? '#b3162e' : '';
  for (const k of ['energy', 'focus', 'mood']) { const b = $('b-' + k); b.querySelector('u').style.width = S[k] + '%'; b.classList.toggle('low', S[k] < 22); }
  $('bphone').classList.toggle('new', S.msgs.some(m => m.new)); $('goaltext').textContent = goal().t;
}
function goal() {
  const at = (map, x, y) => { if (map === 'kos' && mewah()) { map = 'apart'; x = 3.5; y = 3; } return S.map === map ? { x, y } : S.map === 'kos' ? { x: 7, y: 7.6 } : S.map === 'apart' ? { x: 13, y: 13.6 } : S.map === 'kantor' ? { x: 18, y: 22.6 } : MAPS[S.map].wisata ? { x: 1.5, y: 8 } : map === rumah() && S.map === luarRumah() ? { x: 5, y: 6.8 } : { x: 60, y: 6.8 }; };
  const g = (t, m, x, y) => ({ t, at: m && at(m, x, y) }), tk = TK();
  if (MAPS[S.map].wisata) return g('Nikmati dulu. Pulang lewat tanda bus.', luarRumah(), 5, 6.8);
  if (!work(S.day)) return S.t < 1080 ? g(MAPS[S.map].wisata ? 'Nikmati dulu. Pulang lewat tanda bus.' : 'Akhir pekan. Jalan-jalan lewat halte, belanja, atau berkarya di komputer rumah.') : g('Pulang dan tidur. Senin menunggu.', 'kos', 2, 3);
  if (S.map !== 'kantor' && !S.today.office) return S.t < 960 ? g(S.map === rumah() ? 'Keluar dan berangkat ke kantor sebelum 09.00' : 'Pilih kendaraan di halte. Lapar? Warteg buka.', 'kantor') : g('Hari ini bolos. Tidur, besok dijelaskan ke Bu Ratna.', 'kos', 2, 3);
  if (S.map === 'kantor') {
    if (!S.today.standup && S.t < 565) return g('Ke meja meeting untuk standup pukul 09.00', 'kantor', 6, 6.6);
    if (S.done.length >= 6 && !S.contract) return g('Semua tiket magang selesai. Temui Sarah di mejanya.', 'kantor', 4.5, 17);
    if (bab2Beres() && !S.bab3) return g('Semua tiket Bab 2 selesai. Temui Sarah di mejanya.', 'kantor', 4.5, 17);
    if (!tk) return next() ? g('Ambil tiket di papan Linear', 'kantor', 2.5, 9.6) : g('Tidak ada tiket lagi hari ini. Ngobrol, ngopi, lalu pulang.', S.t > 960 ? 'kos' : '');
    if (tk.client && !S.spec) return S.t < 780 ? g('Bu Tini datang pukul 13.00. Isi waktu, atau tunggu di meja meeting.', 'kantor', 6, 6.6) : S.t < 960 ? g('Temui Bu Tini di ruang meeting', 'kantor', 6, 6.6) : g('Bu Tini sudah pulang. Coba lagi besok siang.', 'kos');
    const p = S.prs.find(x => x.id === S.tk.pr); if (p && p.status === 'open' && Git.canMerge(p.branch)) return g(p.at > (S.day + 1) * 1440 ? 'PR direview besok pagi. Boleh pulang.' : 'PR menunggu review Marcus. Ngopi dulu, atau tunggu lewat GitHub.', p.at > (S.day + 1) * 1440 ? 'kos' : 'kantor', 4.5, 13.6);
    return g(`Kerjakan ${tk.id} di mejamu`, 'kantor', 4.5, 13.6);
  }
  return g(MAPS[S.map].wisata ? 'Nikmati dulu. Pulang lewat tanda bus.' : MAPS[S.map].toko ? 'Pulang, atau mampir dulu' : S.t < 1260 ? 'Komputer rumah: freelance, proyek, foto, video, musik, game' : 'Belajar sebentar, lalu tidur sebelum 23.00', 'kos', 2, 3);
}

/* ---------- Tiket ---------- */
function TK() { if (!S || !S.tk) return null; const t = TICKETS.find(x => x.id === S.tk.id) || B2.find(x => x.id === S.tk.id); if (t) return t; return S.daily ? S.daily.tugas ? tiketTugas(S.daily) : { ...S.daily, check: f => dailyCheck(S.daily, f) } : null; }
function next() { const n = S.done.length; if (S.tk) return null; if (n < 6) return wdi(S.day) >= TICKETS[n].min && work(S.day) ? TICKETS[n] : null; if (!S.contract || (S.today.daily || 0) >= 3 || !work(S.day)) return null; if ((S.b2 || 0) < B2.length) return B2[S.b2 || 0]; if (!S.bab3) return null; return n % 4 === 3 ? harian(n) : tiketTugas(tiketAcak()); }
const harian = n => { const d = dailyTicket(n >> 2, S.seed + n); return { ...d, id: 'LW-' + (600 + n), slug: d.slug + '-' + n }; };
const bab2Beres = () => S.contract && (S.b2 || 0) >= B2.length;
function desc(t) { if (!t.client) return t.desc; const s = S.spec; return s ? `Kesepakatan dengan Bu Tini untuk <code>.tombol</code>: background <b>${s.bg}</b>, color <b>${s.fg}</b>, padding <b>${s.pad}</b>, border-radius <b>${s.rad}</b>.` : 'Bu Tini mau tombol pesan yang "lebih pop, tapi tetap elegan". Temui dia di ruang meeting antara 13.00 dan 16.00, sepakati angkanya, baru ngoding.'; }
function steps(t) {
  const L = S.git.L, R = S.git.remote; let l;
  if (t.setup) l = [
    ['Masuk ke folder projects', S.cwd !== '~' || L, 'Terminal selalu berada di satu folder. <code>cd</code> untuk pindah, <code>ls</code> untuk melihat isinya.', 'cd projects'],
    ['Clone repo dari GitHub', L, 'Clone menyalin seluruh proyek beserta riwayatnya ke laptopmu.', 'git clone https://github.com/loopwork/warung-web.git'],
    ['Masuk ke folder warung-web', S.cwd === Git.REPO || L?.installed, 'Perintah git dan npm hanya jalan di dalam folder proyek.', 'cd warung-web'],
    ['Pasang paketnya', L?.installed, 'Ini mengunduh semua yang dibutuhkan proyek. Agak lama, wajar.', 'npm install'],
    ['Jalankan server', L?.dev, 'Server lokal menampilkan situsnya di laptopmu saja.', 'npm run dev'],
    ['Lihat hasilnya di Chrome', S.flags.saw, 'Buka Chrome di dock, pilih tab localhost:3000.', '']];
  else if (t.tugas || t.jenis === 'insiden') l = langkah2(t);
  else if (t.client && !S.spec) l = [['Sepakati desain dengan Bu Tini', 0, 'Ruang meeting, pukul 13.00 sampai 16.00. Pakaian rapi membantu.', '']];
  else {
    const b = S.tk.branch, pr = S.prs.find(x => x.id === S.tk.pr), on = L && b && L.branches[b], ok = f => !t.check(f).length, onB = L?.head === b, sync = on && R[b] && Git.eq(R[b], L.branches[b]);
    const fileHint = t.jenis === 'pr' ? 'app.js' : t.tag === 'HTML' ? 'index.html' : 'style.css';
    if (pr && !Git.canMerge(b)) { const has = on && !Git.ahead(R.main, L.branches[b]).length, mg = L?.merging; l = [
      ['Ambil main terbaru ke branch-mu', mg || has, 'Diego mengubah baris yang sama di main. Tarik perubahannya ke branch-mu, biar tabrakannya diselesaikan di laptopmu.', onB ? 'git pull origin main' : 'git checkout ' + b],
      ['Bereskan tanda konflik di style.css', has || mg && !/^(<{7}|={7}|>{7})/m.test(Object.values(L.work).join('\n')), 'Bagian atas milikmu, bagian bawah milik Diego. Sisakan versi yang disepakati Bu Tini, hapus tiga baris tandanya, lalu simpan.', ''],
      ['Commit hasilnya', has, 'Commit ini menandai konflik sudah selesai.', 'git add . lalu git commit -m "Selesaikan konflik padding tombol"'], ['Push lagi', 0, 'PR di GitHub akan ikut diperbarui.', 'git push']]; }
    else if (pr && pr.status === 'changes') { const fx1 = sync && ok(Git.tip(R[b])), c = on && ok(Git.tip(L.branches[b])); l = [
      ['Perbaiki catatan Marcus', c || on && ok(L.work), 'Baca komentarnya di tab GitHub, lalu perbaiki di VS Code dan simpan.', ''], ['Commit perbaikannya', c, 'Pesannya jelaskan apa yang diperbaiki.', 'git add . lalu git commit -m "Perbaiki sesuai review"'], ['Push', fx1, 'Branch yang sama, PR yang sama.', 'git push'], ['Minta review ulang di GitHub', 0, 'Tombolnya ada di bawah PR-mu.', '']]; }
    else l = [
      ['Mulai dari main terbaru', on || L && L.head === 'main' && !Git.ahead(R.main, L.branches.main).length, 'Pekerjaan kemarin sudah masuk main di GitHub. Laptopmu belum tahu sampai kamu menariknya.', L && L.head !== 'main' ? 'git checkout main' : 'git pull'],
      ['Buat branch baru', on, 'Branch itu ruang kerjamu sendiri. main tetap aman.', `git checkout -b ${t.slug}`],
      ['Ubah kodenya di VS Code, lalu simpan', on && ok(L.work), `Buka ${fileHint}. Bandingkan hasilnya di localhost:3000.${L && !L.dev ? ' Server mati, nyalakan lagi dengan <code>npm run dev</code>.' : ''}`, ''],
      ['Pilih dan commit perubahan', on && ok(Git.tip(L.branches[b])), 'add memilih, commit menyimpan. Cek dulu dengan <code>git status</code>.', `git add . lalu git commit -m "${t.title.replace(/"/g, '')}"`],
      ['Push branch ke GitHub', R[b] && sync && ok(Git.tip(R[b])), 'Push pertama perlu <code>-u origin</code> supaya Git tahu tujuannya.', `git push -u origin ${b || t.slug}`],
      ['Buka pull request', pr, 'Chrome, tab GitHub. Beri judul yang jelas.', ''],
      ['Lolos review Marcus', pr?.status === 'approved', 'Biasanya sekitar 40 menit. Boleh ditinggal ngopi.', ''],
      ['Merge', 0, 'Pencet Merge pull request. Kodemu masuk ke situs Bu Tini.', '']];
  }
  let any = false; for (let i = l.length - 1; i >= 0; i--) { any = any || !!l[i][1]; l[i] = { t: l[i][0], done: any, why: l[i][2], cmd: l[i][3] }; }
  if (l.length && l.every(x => x.done)) l[l.length - 1].done = false; return l;
}
function finishSetup() { if (!S.tk || S.tk.id !== 'LW-101') return; S.skill.git += 4; complete('LW-101 Siapkan proyek warung-web', 0); toast('Situsnya jalan di laptopmu. LW-101 selesai!'); Snd.play('win'); msg('marcus', 'Mantap, localhost-mu hidup. Sekarang ambil tiket pertama di papan Linear. Ingat: branch dulu, baru ngoding.'); }
function complete(label) { S.done.push(label); if (B2[S.b2 || 0]?.id === S.tk.id) S.b2 = (S.b2 || 0) + 1; if (S.done.length > 6) S.today.daily = (S.today.daily || 0) + 1; if (S.tk.branch) S.old.push(S.tk.branch); S.tk = null; S.daily = null; Lap.refresh(); hud(); save(); }
function newPR(branch, title) {
  if (!S.tk) { toast('Branch ini tidak terhubung ke tiket mana pun.', 'bad'); return; }
  const x = { id: 41 + S.prs.length, branch, title, status: 'open', cm: [], tries: 0 }; S.prs.push(x); S.tk.pr = x.id; S.tk.branch = branch; S.skill.git += 1; Snd.play('ok'); askReview(x); if (!Git.canMerge(branch)) toast('GitHub: branch ini konflik dengan main. Cek catatan tiket.', 'bad');
}
function askReview(x) { x.status = 'open'; x.seen = Git.last(S.git.remote[x.branch]); let a = abs() + (relasi('marcus') > 55 ? 28 : 40) * (bakat('percaya') ? .5 : 1); const gawat = TK()?.jenis === 'insiden'; if (gawat) a = abs() + 4; if (!gawat && S.t + 40 > 1020 || !work(S.day) || S.t < 540) { let d = S.t < 540 && work(S.day) ? S.day : S.day + 1; while (!work(d)) d++; a = d * 1440 + 580; } x.at = a; toast('Marcus diberi tahu. Review sekitar ' + (Math.floor(a / 1440) > S.day ? 'besok pagi' : 'pukul ' + clock(a % 1440))); addMin(3); Lap.refresh(); save(); }
function waitReview() { const x = S.prs.find(p => p.status === 'open'); if (!x) return; if (Math.floor(x.at / 1440) > S.day) { toast('Marcus baru sempat hari kerja berikutnya. Pulang dulu, istirahat.'); return; } const m = x.at - abs(); if (m > 0) addMin(m + .5); checkReview(); }
function checkReview() {
  const x = S.prs.find(p => p.status === 'open'); if (!x || abs() < x.at) return; const f = Git.tip(S.git.remote[x.branch]), t = TK(); if (!t) return; x.seen = Git.last(S.git.remote[x.branch]);
  const bad = t.check(f); if (bad.some(x => x.startsWith('Tes otomatis masih'))) return; if (!Git.canMerge(x.branch)) bad.unshift('Branch-mu konflik dengan main. Tarik main terbaru ke branch ini dan bereskan dulu.'); x.tries++;
  const mine = Git.ahead(S.git.remote[x.branch], S.git.remote.main).map(i => S.git.commits[i]).filter(c => c.who === S.name && !c.msg.startsWith('Merge')), lazy = mine.some(c => c.msg.length < 8 || /^(update|fix|wip|test|asdf|coba)\b.{0,3}$/i.test(c.msg));
  if (bad.length) { x.status = 'changes'; x.cm.push({ ok: 0, l: bad }); rep(-1); }
  else { x.status = 'approved'; x.lazy = lazy; x.cm.push({ ok: 1, l: [['Rapi. Silakan merge.', 'Diff-nya kecil dan jelas. Suka.', 'Sudah kucoba di laptopku, aman.'][x.id % 3], ...(lazy ? ['Catatan kecil: pesan commit-mu terlalu pendek. Tulis apa yang berubah ya.'] : [])] }); }
  Lap.refresh(); save(); const ok = !bad.length;
  if (S.map === 'kantor' && !Lap.on && !busy && !modalOn()) { const m = npcs.find(n => n.id === 'marcus'); if (m) { m.visit = { ok, till: abs() + 45 }; m.path = null; return; } }
  if (Lap.on) { toast(ok ? 'Marcus menyetujui PR-mu.' : 'Marcus minta perbaikan. Baca komentarnya di GitHub.', ok ? 'msg' : 'bad'); Lap.show('chrome', 'gh'); } else msg('marcus', ok ? 'PR kamu udah ku-review ya. Aman, silakan merge.' : 'PR kamu udah ku-review ya. Ada yang perlu dibetulkan, cek komentarnya.');
}
function mergeTicket(x) {
  const t = TK(); if (!t || x.status !== 'approved') return; Git.mergePR(x.branch, x.title); x.status = 'merged'; const clean = x.tries === 1 && !x.lazy; if (clean) S.clean++; rep(clean ? 6 : 3); if (!S.tk.helped) S.indep = cl(S.indep + 5);
  if (t.jenis === 'pr') { S.lab = (S.lab || 0) + 1; earn(clean ? 180000 : 130000, 'Insentif sprint'); } if (t.jenis === 'insiden') { const m = Math.round(abs() - S.tk.awal), u = Math.max(100000, 500000 - m * 2500); earn(Math.round(u / 1000) * 1000, `Bonus darurat, ${m} menit`); msg('tini', 'Sudah muncul lagi! Pesanan langsung masuk. Terima kasih, Nak.'); }
  const k = t.jenis === 'pr' ? 'js' : t.jenis === 'insiden' ? 'git' : t.tag === 'HTML' ? 'html' : 'css'; S.skill[k] += 5; S.skill.git += 3; fx({ mood: 10 }); if (t.client && S.spec.bonus) earn(S.spec.bonus, 'Bonus proyek dari Bu Tini'); complete(`${t.id} ${t.title}`); Snd.play('win'); addMin(3); toast(clean ? `${t.id} selesai dalam sekali review. Reputasi tim naik.` : `${t.id} selesai dan masuk main.`); cekBakat(); if (bab2Beres() && !S.bab3) msg('sarah', 'Situs Bu Tini sekarang hidup beneran. Mampir ke mejaku ya.');
  if (S.done.length === 6 && !S.contract) msg('sarah', 'Aku lihat tiket terakhirmu sudah merge. Mampir ke mejaku ya, ada yang mau kubicarakan.');
}

/* ---------- Dialog ---------- */
let dres = null;
function face(who) { const d = $('dlg'), n = who === 'kamu' ? { skin: 1, nm: S.name, job: '' } : NPCS[who]; d.classList.toggle('nop', !n.skin); if (n.skin) wajah(d.querySelector('canvas'), who); d.querySelector('b').textContent = n.nm; d.querySelector('small').textContent = n.job || ''; }
function ask(who, text, opts, code) {
  return new Promise(r => {
    face(who); const d = $('dlg'), p = d.querySelector('p'), o = d.querySelector('.opts'); d.hidden = false; d.querySelector('pre')?.remove(); if (code) { const e = document.createElement('pre'); e.textContent = code; p.after(e); } p.textContent = text; Snd.play('tap');
    o.innerHTML = ''; (opts || ['Lanjut']).forEach((t, i) => { const b = document.createElement('button'); b.textContent = opts ? `${i + 1}. ${t}` : t; if (!opts) b.className = 'next'; b.onclick = () => { dres = null; d.hidden = true; r(i); }; o.append(b); }); dres = i => o.children[i] && o.children[i].click(); if (!opts) o.firstChild.focus(); near = null;
  });
}
const say = async (who, ...ts) => { for (const t of ts) await ask(who, t); };
async function run(f) { if (busy) return; busy = true; try { await f(); } catch (e) { console.error(e); } busy = false; $('dlg').hidden = true; hud(); save(); }
async function quiz(n, k) {
  const pool = QUIZ.filter(q => k ? q.k === k : !['git', 'aman'].includes(q.k)), pick = pool.map(q => [Math.random() + (S.seen.includes(QUIZ.indexOf(q)) ? 1 : 0), q]).sort((a, b) => a[0] - b[0]).slice(0, n); let ok = 0;
  for (let i = 0; i < pick.length; i++) if (await one(pick[i][1], 'kamu', `(${i + 1}/${pick.length}) `)) ok++; return ok;
}
async function one(q, who, pre = '') { const id = QUIZ.indexOf(q), ord = q.o.map((_, i) => i).sort(() => Math.random() - .5); S.seen = [...S.seen.filter(x => x !== id), id].slice(-14); const a = ord[await ask(who, pre + q.q, ord.map(i => q.o[i]), q.code)], ok = a === q.a; Snd.play(ok ? 'ok' : 'no'); await ask(who, (ok ? 'Benar. ' : `Belum tepat. Jawabannya: ${q.o[q.a]} `) + q.w); return ok; }

/* ---------- Panel ---------- */
const modalOn = () => !$('modal').hidden;
function modal(html, noClose, sisi) { const m = $('modal'), p = m.firstChild; m.hidden = false; p.classList.remove('gelap'); m.classList.toggle('samping', !!sisi); p.classList.toggle('sisi', !!sisi); m.dataset.lock = noClose ? 1 : ''; p.innerHTML = html + (noClose ? '' : '<div class="foot"><button class="btn" data-x>Tutup</button></div>'); p.scrollTop = 0; p.querySelectorAll('[data-x]').forEach(b => b.onclick = closeModal); p.querySelector('button')?.focus({ preventScroll: true }); return p; }
function closeModal() { $('modal').hidden = true; hud(); save(); }
/* Pratinjau karakter: berjalan dan berputar */
function pratinjau() { const t = performance.now() / 1000, L = me(), a = calm ? 0 : [0, 0, 3, 1, 2][(t / 1.6 | 0) % 5], fr = calm ? 0 : (t * 7 | 0) % 4; document.querySelectorAll('canvas.pv').forEach(c => { const g = c.getContext('2d'); g.clearRect(0, 0, 40, 32); g.imageSmoothingEnabled = false; shadow(g, 20, 28); g.drawImage(sprite(L, a, fr), 10, 2); }); }
/* Panel kustomisasi: dipakai di layar judul, lemari, dan dekor kamar */
function pilihan(el, def, get, set, tab, onTab) {
  const T = Object.keys(def), [fk, rows] = def[tab], sc = el.querySelector('.opsi')?.scrollTop || 0, same = el.dataset.tab === tab; el.dataset.tab = tab;
  el.innerHTML = `<div class="tabk" role="tablist">${T.map(t => `<button type="button" role="tab" aria-selected="${t === tab}" data-tb="${t}">${t}</button>`).join('')}</div><div class="opsi">${rows === 'barang' ? barang() : rows.map(([k, nm, o]) => { if (k === 'sablon' && (S ? S.outfit : 'kaos') !== 'kaos') return ''; if (k === 'motor' && !S.inv.motor) return '<p>Belum punya motor. Bengkel Pak Jaya menjual bebek bekas yang masih sehat.</p>'; if (k === 'helm' && !S.inv.motor) return ''; const v = String(get(k)); if (typeof o === 'string' && o !== 'outfit') { const c = o === 'hcol+' ? [...PAL.hcol, ...(GAYA[get('hair')] === 'hijab' ? PAL.kain.filter(x => !PAL.hcol.includes(x)) : [])] : PAL[o]; return `<fieldset><legend>${nm}</legend><div class="sw">${c.map(x => `<button type="button" data-k="${k}" data-v="${x}" aria-pressed="${x === v}" aria-label="${nm} ${x || 'mati'}" style="background:${x || 'repeating-linear-gradient(45deg,#fff 0 6px,#ddd 6px 12px)'}"></button>`).join('')}</div></fieldset>`; } const e = o === 'outfit' ? Object.fromEntries((S ? S.outfits : ['kaos']).map(x => [x, OUTFITS[x].nm])) : o; return `<fieldset><legend>${nm}</legend><div class="chip">${Object.entries(e).map(([x, l]) => `<button type="button" data-k="${k}" data-v="${esc(x)}" aria-pressed="${x === v}">${esc(l)}</button>`).join('')}</div>${k === 'top' ? '<small>Atasan lain dijual di Distro Melati.</small>' : ''}</fieldset>`; }).join('')}</div>`;
  if (same) el.querySelector('.opsi').scrollTop = sc; el.querySelectorAll('[data-tb]').forEach(b => b.onclick = () => onTab(b.dataset.tb)); el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; set(k, v); Snd.play('tap'); pilihan(el, def, get, set, tab, onTab); el.querySelector(`[data-k="${k}"][data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true }); });
  el.querySelectorAll('[data-beli]').forEach(b => b.onclick = () => { const x = BARANG.find(q => q[0] === b.dataset.beli); pay(x[2], x[1]); S.deco.own[x[0]] = 1; if (x[0] === 'led') S.deco.led = '#ff4f8b'; fx({ mood: 6 }); Snd.play('cash'); pilihan(el, def, get, set, tab, onTab); });
}
const barang = () => BARANG.map(([id, nm, h, n]) => { const p = S.deco.own[id]; return `<div class="item"><div><b>${nm}</b><span>${n}</span></div>${p ? '<b class="punya">Terpasang</b>' : `<button type="button" class="btn sm" data-beli="${id}" ${S.money < h ? 'disabled' : ''}>${rp(h)}</button>`}</div>${id === 'led' && p ? `<div class="sw">${PAL.led.map(x => `<button type="button" data-k="led" data-v="${x}" aria-pressed="${x === (S.deco.led || '')}" aria-label="LED ${x || 'mati'}" style="background:${x || 'repeating-linear-gradient(45deg,#fff 0 6px,#ddd 6px 12px)'}"></button>`).join('')}</div>` : ''}`; }).join('');
const cusGet = c => k => k === 'top' ? (S ? S.outfit : 'kaos') : k === 'topc' ? spek().topc : c[k];
const cusSet = c => (k, v) => { if (k === 'top') { if (S) S.outfit = v; } else if (k === 'topc') c.tc[S ? S.outfit : 'kaos'] = v; else c[k] = ['fem', 'tinggi', 'build', 'jam'].includes(k) ? +v : v; };
function acak(c) { const r = a => a[Math.random() * a.length | 0]; for (const [, rows] of Object.values(CUS)) for (const [k, , o] of rows) if (k !== 'top') cusSet(c)(k, r(typeof o === 'string' ? PAL[o.replace('+', '')] : Object.keys(o))); if (GAYA[c.hair] === 'hijab') c.fem = 1; if (c.fem) c.beard = '-'; else if (c.bot === 'rok') c.bot = 'jeans'; }
function studio(tab = 'Pakaian') { P.x = 6.5 * 16; P.y = 4.9 * 16; P.dir = 0; const p = modal('<div class="atas"><canvas class="pv" width="40" height="32"></canvas><h2>Gaya hari ini</h2></div><div class="pil"></div><div class="row"><button type="button" class="btn sm" id="ack">Acak</button></div>', 0, 1), e = p.querySelector('.pil'), go = t => pilihan(e, CUS, cusGet(S.cus), cusSet(S.cus), t, go); go(tab); $('ack').onclick = () => { acak(S.cus); go(e.dataset.tab); }; }
function dekor(tab = 'Kamar') { const D = { cat: '#8ec7b8', lantai: 'tegel', sprei: '#2f8f83', karpet: '#8e2f4a', poster: S.inv.poster ? 0 : -1, motor: '#e8435a', helm: '#f4c430', alas: '' }, p = modal('<h2>Dekor</h2><p>Barang yang terpasang menambah Mood tiap pagi.</p><div class="pil"></div>', 0, 1), e = p.querySelector('.pil'), go = t => pilihan(e, DEKOR, k => S.deco[k] ?? D[k], (k, v) => { S.deco[k] = k === 'poster' ? +v : v; }, t, go); go(tab); }
function shop(id) {
  const s = SHOPS[id], hours = { warteg: [360, 1320], kafe: [480, 1380], gym: [360, 1290], ...JAMTOKO }[id] || [480, 1260]; if (S.t < hours[0] || S.t > hours[1]) { toast(`${s.nm} buka pukul ${clock(hours[0])} sampai ${clock(hours[1])}.`); return; }
  const p = modal(`<h2>${s.nm}</h2><p>${s.sub} Uangmu <b>${rp(S.money)}</b>.</p>${s.items.map(i => { if (i.rig) { const r = RIG[i.rig], n = rig(i.rig), b = r.t[n], no = !S.inv.pc; return `<div class="item"><div><b>${r.nm}${b ? ': ' + b[0] : ''}</b><span>${no ? 'Butuh PC rakitan dulu. ' : ''}${r.n}. Terpasang: ${n ? r.t[n - 1][0] : 'bawaan'}</span></div><button class="btn sm" data-b="${i.id}" ${!b || no || S.money < b[1] ? 'disabled' : ''}>${b ? rp(b[1]) : 'Mentok'}</button></div>`; } if (i.dek) { const p = S.deco.own[i.id], no = !mewah(); return `<div class="item"><div><b>${i.nm}</b><span>${no && !p ? 'Tidak muat di kamar kos. Butuh apartemen. ' : ''}${i.note}</span></div><button class="btn sm" data-b="${i.id}" ${p || no || S.money < i.price ? 'disabled' : ''}>${p ? 'Punya' : rp(i.price)}</button></div>`; } const has = i.wear ? S.outfits.includes(i.id) : i.own && S.inv[i.id], no = i.need && !S.inv[i.need]; return `<div class="item"><div><b>${i.nm}</b><span>${i.note}</span></div><button class="btn sm" data-b="${i.id}" ${has || no || S.money < i.price ? 'disabled' : ''}>${has ? 'Punya' : rp(i.price)}</button></div>`; }).join('')}`);
  p.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const i = s.items.find(x => x.id === b.dataset.b); if (i.rig) { const q = RIG[i.rig].t[rig(i.rig)]; pay(q[1], RIG[i.rig].nm + ' ' + q[0]); S.rig[i.rig] = rig(i.rig) + 1; Snd.play('cash'); fx({ mood: 8 }); toast(`${RIG[i.rig].nm} ${q[0]} terpasang.`); shop(id); return; } if (i.dek) { pay(i.price, i.nm); S.deco.own[i.id] = 1; Snd.play('cash'); fx({ mood: 10 }); toast(`${i.nm} sudah dipasang di apartemen.`); shop(id); return; } if (i.stok) S.bahan = (S.bahan || 0) + i.stok; if (i.id === 'jamtangan') rep(5); pay(i.price, i.nm); Snd.play('cash'); if (i.fx) { fx(i.fx); addMin(i.min); toast(`${i.nm}. ${i.note}`); if (i.fx.energy > 0) S.today.ate = 1; } if (i.own) S.inv[i.id] = 1; if (i.wear) { S.outfits.push(i.id); S.outfit = i.id; fx({ mood: 5 }); } if (i.id === 'motor') S.fuel = 3; if (i.fuel) S.fuel += i.fuel; if (S.t < 1440) shop(id); });
}
function phone() {
  const w = work(S.day), sk = { git: 'Git', html: 'HTML', css: 'CSS', js: 'JavaScript' };
  const p = modal(`<h2>${clock(S.t)}, ${dateLabel(S.day)}</h2><p>${S.rain ? 'Prakiraan: hujan pagi ini.' : 'Prakiraan: cerah berawan.'}</p><button class="btn sm" id="pfoto">Ambil foto di sini</button>
  <h3>Pesan</h3>${S.msgs.slice(0, 6).map(m => `<div class="msg1"><canvas width="96" height="96" data-w="${m.who}"></canvas><div><b>${NPCS[m.who].nm}</b> <small>${dateLabel(m.day)} ${clock(m.t)}</small><p>${esc(m.text)}</p></div></div>`).join('')}
  <h3>Jadwal</h3><div class="kv">${w ? '<span>Daily standup</span><b>09.00</b><span>Makan siang</span><b>12.00</b><span>Pulang</span><b>17.00</b>' : '<span>Kantor libur</span><b>Sabtu dan Minggu</b>'}<span>Gajian</span><b>Tanggal 25</b><span>Sewa ${KOS[S.kos].nm.toLowerCase()}</span><b>Tanggal 1, ${rp(KOS[S.kos].rent)}</b></div>
  <h3>Kemajuan</h3>${Object.entries(sk).map(([k, n]) => `<div class="sk"><span>${n}</span><i><u style="width:${Math.min(100, S.skill[k] * 2)}%"></u></i><b>${Math.round(S.skill[k])}</b></div>`).join('')}<div class="kv" style="margin-top:8px"><span>Jabatan</span><b>${S.bab3 ? 'Frontend Engineer' : S.contract ? 'Junior Frontend' : 'Anak magang'}</b><span>Pengikut kanal</span><b>${kanal().ikut.toLocaleString('id-ID')}</b><span>Reputasi tim</span><b>${Math.round(S.rep)}</b><span>Kemandirian</span><b>${Math.round(S.indep)}</b><span>Tiket selesai</span><b>${S.done.length}</b><span>Telat</span><b>${S.late} kali</b>${S.flags.kode ? `<span>Jejak digital</span><b>${Math.round(S.heat || 0)} dari 100</b>` : ''}</div><h3>Hubungan</h3><div class="kv">${Object.keys(DESK).map(i => `<span>${NPCS[i].nm}</span><b>${relasi(i) > 75 ? 'Dekat' : relasi(i) > 50 ? 'Akrab' : relasi(i) > 25 ? 'Kenal' : 'Dingin'}</b>`).join('')}</div>
  <h3>Rekening ${rp(S.money)}</h3><div class="kv">${S.ledger.slice(0, 7).map(l => `<span>${esc(l[1])}</span><b>${l[2] > 0 ? '+' : '-'}${rp(Math.abs(l[2]))}</b>`).join('') || '<span>Belum ada transaksi</span>'}</div>`);
  $('pfoto').onclick = () => { closeModal(); const n = { kos: 'Kamar kos', kantor: 'Kantor Loopwork', apart: 'Apartemen' }; jepret(n[S.map] || NAMA[S.map]); }; p.querySelectorAll('[data-w]').forEach(c => wajah(c, c.dataset.w)); S.msgs.forEach(m => m.new = 0); hud();
}
function menu() {
  const p = modal(`<h2>Menu</h2><p>Sedang diputar: <b>${Snd.judul}</b>. Game tersimpan otomatis di browser ini.</p><div class="row"><button class="btn" id="ms">Musik: ${Snd.on ? 'nyala' : 'mati'}</button><button class="btn" id="mn">Lagu berikutnya</button><button class="btn" id="mr">Mulai dari awal</button></div>
  <h3>Kontrol</h3><div class="kv"><span>Jalan</span><b>WASD atau panah</b><span>Interaksi, lanjut dialog</span><b>E</b><span>Pilihan dialog</span><b>1, 2, 3</b><span>Ponsel</span><b>P</b><span>Tutup panel atau laptop</span><b>Esc</b></div><h3>Tentang</h3><p>Versi ini berisi Bab 1, Anak Magang, dan Bab 2, Situs yang Hidup. Setelah itu tiket acak tetap jalan. Bab 3 dan 4 belum dibuat. Semua gambar dan musik dibuat dari kode, khusus untuk game ini.</p>`);
  $('ms').onclick = e => { S.snd = Snd.toggle() ? 1 : 0; menu(); }; $('mn').onclick = () => { Snd.lewati(); menu(); };
  $('mr').onclick = e => { if (e.target.dataset.y) { try { localStorage.removeItem(KEY); } catch (e) { } S.v = 0; playing = false; S = null; closeModal(); titleOn(); } else { e.target.dataset.y = 1; e.target.textContent = 'Yakin? Semua hilang'; } };
}

/* ---------- Hari ---------- */
async function fade(text, mid) { const f = $('fade'); f.firstChild.textContent = text; f.classList.add('on'); await wait(420); await mid?.(); await wait(text ? 1500 : 150); f.classList.remove('on'); await wait(300); }
async function sleep(kind) {
  const was = busy; busy = true; const late = S.t >= 1380, ate = S.today.ate, skipped = work(S.day) && !S.today.office;
  await fade(`${{ begadang: 'Begadang.', tahan: 'Ruang tahanan.' }[kind] || 'Selamat tidur.'}\n${dateLabel(S.day + 1)}`, () => {
    if (skipped) { rep(-8); }
    S.day++; S.today = {}; const hh = S.heat || 0; if (kind !== 'tahan' && hh > 18 && Math.random() < (hh - 10) / 115) S.today.gerebek = 1; S.heat = Math.max(0, hh - 7); const g = S.inv.bulanan ? 6 : 0; S.energy = cl((kind === 'begadang' ? 58 : late ? 72 : 94) + g - (ate ? 0 : 12) + S.kos * 3 + (S.inv.vitamin ? 4 : 0)); S.focus = cl(66 + (S.inv.kursi ? 10 : 0) + (S.inv.kursigame ? 8 : 0) + (S.inv.tanaman ? 4 : 0) + S.kos * 5 - (kind === 'begadang' ? 22 : late ? 10 : 0)); S.mood = cl(S.mood * .7 + 22 + (S.inv.figurine ? 5 : 0) + (S.inv.poster ? 4 : 0) + (OUTFITS[S.outfit].mood || 0) + Math.min(12, Object.keys(S.deco.own).length * 1.6));
    S.t = kind === 'begadang' ? 450 : 390; S.rain = Math.abs(Math.sin((S.day + S.seed) * 12.9)) < .36 ? 1 : 0; if (S.git.L) S.git.L.dev = false;
    const d = dt(S.day).getDate(); if (d === 25) { const jr = S.contract && S.day - S.contract > 10; earn(S.bab3 ? 11000000 : jr ? 6000000 : 1500000, S.bab3 ? 'Gaji Frontend Engineer' : jr ? 'Gaji Junior Frontend' : 'Uang saku magang'); }; if (d === 1) { const r = KOS[S.kos].rent; pay(r, 'Sewa ' + KOS[S.kos].nm.toLowerCase()); toast(`Tanggal satu. Sewa ${rp(r)} terpotong.`); if (S.money < 0 && mewah()) { S.nunggak = (S.nunggak || 0) + 1; if (S.nunggak > 1) { S.kos = 0; S.nunggak = 0; delete bg.apart; msg('bukos', 'Pihak apartemen telepon Ibu. Tidak apa-apa, kamarmu yang dulu masih ada. Pulang saja.'); } else toast('Sewa apartemen menunggak. Sekali lagi, unitnya ditarik.', 'bad'); } else if (S.money < 0) msg('bukos', 'Uang sewanya kurang ya, Nak? Ibu kasih waktu. Cari tambahan malam-malam juga boleh, asal jangan sakit.'); }
    if (skipped) msg('ratna', 'Kemarin kamu tidak masuk tanpa kabar. Lain kali hubungi saya dulu ya.');
    const M = { 1: ['priya', 'Tombol pesan di situs Bu Tini itu abu-abu banget. Tiketnya sudah kutulis di Linear.'], 2: ['sarah', 'Bu Tini menemukan salah ketik sebelum kita. Tolong diburu hari ini.'], 3: ['marcus', 'Hari ini tiketmu bukan cuma ganti teks. Contek pola yang sudah ada, itu bukan curang.'], 4: ['sarah', 'Siang ini Bu Tini datang jam 13.00. Kamu yang pegang meeting-nya. Pakai baju yang rapi kalau ada.'], 5: ['bukos', 'Libur jangan di kamar terus. Ada tukang cilok di taman.'] }[S.day]; if (M) msg(...M);
    S.ajak = ''; pemasukanProyek(); if (mewah()) setMap('apart', 5.5, 4.6, 3); else setMap('kos', 3.6, 4.6, 3); delete bg.kos; save();
  }); if (S.today.gerebek) { S.today.gerebek = 0; Snd.play('door'); await polisi(); $('dlg').hidden = true; } busy = was; hud();
}

/* ---------- Aksi ---------- */
const ACT = {
  tidur: () => run(async () => { const can = work(S.day) ? S.t >= 1080 : S.t >= 840, i = await ask('kamu', can ? 'Kasur memanggil.' : 'Masih terlalu pagi buat tidur, tapi rebahan boleh.', [...(can ? ['Tidur sampai pagi'] : []), 'Rebahan satu jam', 'Nggak jadi']); if (can && i === 0) await sleep(); else if (i === (can ? 1 : 0)) { fx({ energy: 7, mood: 3 }); addMin(60); toast('Satu jam lewat begitu saja. Energy +4.'); } }),
  laptop: () => { P.dir = 1; Lap.open('kos'); },
  lemari: () => run(async () => { const i = await ask('kamu', 'Lemari penuh, tapi rasanya tidak punya baju.', ['Ganti gaya dan pakaian', 'Dekor kamar, meja, dan motor', 'Tutup']); if (i === 0) studio(); if (i === 1) dekor(); }),
  masak: () => run(async () => { const i = await ask('kamu', 'Dapur mini: satu kompor, dua panci, banyak harapan.', ['Mie telur, Rp7.000 (Energy +22, 15 menit)', 'Nasi, tempe, sayur bening, Rp11.000 (Energy +36, 35 menit)', 'Nggak jadi']); if (i > 1) return; const c = [7000, 11000][i]; if (S.money < c) { toast('Uangnya kurang. Coba ambil freelance di laptop.', 'bad'); return; } pay(c, 'Masak sendiri'); fx({ energy: [22, 36][i], mood: i * 4 }); S.today.ate = 1; addMin([15, 35][i]); toast('Kenyang, dan lebih murah daripada jajan.'); }),

  halte: () => run(halte), keluarkantor: () => run(async () => { if (S.t < 1020 && work(S.day)) { const i = await ask('kamu', TK() ? 'Belum jam lima, dan tiketmu masih terbuka. Pulang sekarang?' : 'Belum jam lima. Pulang duluan?', ['Pulang saja', 'Lanjut kerja dulu']); if (i) return; if (S.t < 960) { rep(-3); toast('Sarah melihatmu pulang cepat. Reputasi -3.', 'bad'); } } await leave(luarRumah()); }),
  bangku: () => run(async () => { const i = await ask('kamu', 'Taman kecil di seberang kos. Anginnya enak.', ['Duduk 30 menit', 'Telepon Ibu', 'Lanjut jalan']); if (i === 0) { fx({ mood: 9, focus: 8 }); addMin(30); toast('Mood +9, Focus +8'); } if (i === 1) { if (S.today.ibu) { await say('kamu', 'Tadi sudah telepon. Ibu pasti sedang nonton sinetron.'); return; } S.today.ibu = 1; await say('kamu', S.done.length > 3 ? '"Ibu nggak ngerti branch itu apa, tapi kedengarannya kamu senang. Itu sudah cukup."' : '"Sudah makan? Jangan mie terus. Kerjanya susah nggak?" Kamu bilang lancar. Hampir benar.'); fx({ mood: 16 }); addMin(20); toast('Mood +16'); } }),
  cilok: () => { if (S.money < 5000) { toast('Uangnya kurang.', 'bad'); return; } pay(5000, 'Cilok'); fx({ energy: 8, mood: 5 }); addMin(4); Snd.play('cash'); toast('Cilok bumbu kacang. Energy +8, Mood +5'); },
  kucing: () => { if (S.today.cat) { toast('Kucingnya sudah kenyang disayang.'); return; } S.today.cat = 1; kalung(); fx({ mood: 8 }); Snd.play('ok'); toast('Kucing oranye mendengkur. Mood +8'); },
  meja: () => { P.x = 4.5 * 16; P.y = 12.8 * 16; P.dir = 0; P.pose = 'ketik'; Lap.open('kantor'); },
  linear: () => run(async () => {
    if (S.tk) { await say('kamu', `Kartu ${S.tk.id} masih ada di kolom "Dikerjakan". Satu tiket sampai selesai dulu.`); return; } const t = next();
    if (!t) { await say('kamu', S.done.length >= 6 && !S.contract ? 'Kolom magangmu kosong. Sarah menunggu di mejanya.' : 'Tidak ada kartu lagi buat hari ini. Tiket berikutnya ditempel besok.'); return; }
    const i = await ask('kamu', `${t.id}: ${t.title}`, ['Ambil tiket ini', 'Nanti dulu']); if (i) return; S.tk = { id: t.id, start: abs() }; if (!TICKETS.includes(t) && !B2.includes(t)) S.daily = { ...t }; if (t.bab) ambilTiket2(t); Snd.play('ok'); toast(`${t.id} pindah ke kolom Dikerjakan.`);
    if (t.id === 'LW-102') await say('marcus', 'Tiket kode pertamamu. Polanya selalu sama: branch, ubah, add, commit, push, pull request.', 'Hafalkan urutannya, bukan perintahnya. Perintah bisa dicari.'); if (t.client) await say('priya', 'Tiket ini belum bisa dikoding. Bu Tini baru datang jam satu siang. Dengarkan dulu maunya apa, ya.');
  }),
  rapat: () => run(rapat),
  kopi: () => { if ((S.today.kopi || 0) >= 3) { toast('Tangan sudah gemetar. Cukup tiga gelas.', 'bad'); return; } S.today.kopi = (S.today.kopi || 0) + 1; fx({ focus: [26, 14, 6][S.today.kopi - 1], energy: 3 }); addMin(6); Snd.play('ok'); toast(`Kopi pantry, gratis. Focus +${[26, 14, 6][S.today.kopi - 1]}`); },
  sofa: () => { fx({ mood: 3, energy: 4 }); addMin(15); toast('Rebahan sopan 15 menit. Energy +3'); },
  figma: () => run(async () => { await say('priya', S.spec ? `Tombol Bu Tini: ${S.spec.bg}, teks ${S.spec.fg}, padding ${S.spec.pad}, radius ${S.spec.rad}. Sudah kutempel di sini.` : 'Ini papan warna Warung Bu Tini: kuning kunyit, merah sambal, hijau daun pisang.'); })
};
async function rapat() {
  if (S.today.standup || S.t > 565 || !work(S.day)) {
    const t = TK(); if (t && t.client && !S.spec && S.t < 960) { if (S.t < 780) { const i = await ask('kamu', 'Bu Tini baru datang pukul 13.00.', ['Tunggu di sini sampai 13.00', 'Kerjakan yang lain dulu']); if (i) return; addMin(780 - S.t); snap(); hud(); } await client(); return; }
    await say('kamu', 'Ruang meeting kosong. Di papan masih ada sisa coretan sprint minggu lalu.'); return;
  }
  if (S.t < 537) { const i = await ask('kamu', 'Standup mulai pukul 09.00.', ['Tunggu di sini', 'Nanti balik lagi']); if (i) return; addMin(538 - S.t); snap(); hud(); await wait(500); } await standup();
}
async function standup() {
  S.today.standup = 1; const n = S.done.length, d = S.day, tk = TK(); P.x = 6.5 * 16; P.y = 7.6 * 16; P.dir = 1; P.pose = 'duduk';
  if (!d) await say('sarah', `Semuanya, ini ${S.name}, anak magang baru kita. Pegang situs Warung Bu Tini, dibimbing Marcus.`); else await say('sarah', `Pagi. ${dateLabel(d)}. Singkat saja ya, siapa mulai?`);
  await say('diego', ['API menu sudah jalan. Kalau error, itu berarti kalian salah kirim.', 'Kemarin beres-beres database. Hari ini juga. Besok kemungkinan besar juga.', 'Aku mau samakan gaya tombol halaman admin. Kecil kok, nggak akan ganggu siapa-siapa.'][d >= 3 ? 2 : d % 2]); await say('priya', ['Warna warung sudah final. Aku tempel di papan desain.', 'Lagi merapikan ikon menu. Soto itu susah digambar.'][d % 2]);
  const i = await ask('sarah', `${S.name}, kamu?`, n ? [`Kemarin ${S.done[n - 1].split(' ')[0]} selesai, hari ini lanjut ${tk ? tk.id : 'tiket berikutnya'}.`, 'Semua lancar, gampang banget.', 'Aku agak bingung, boleh minta ditemani Marcus sebentar?'] : ['Hari ini menyiapkan laptop dan clone repo.', 'Siap langsung ngoding fitur besar!', 'Jujur, aku masih gugup.']);
  if (i === 0) { await say('sarah', 'Jelas. Terima kasih.'); rep(3); fx({ focus: 6 }); toast('Update yang jelas. Reputasi +3, Focus +6'); }
  if (i === 1) { await say('marcus', n ? 'Hmm. Kalau gampang, nanti kuminta kamu jelaskan ke Diego ya.' : 'Semangatnya kusuka. Repo-nya di-clone dulu tapi.'); fx({ mood: 6 }); rep(-1); }
  if (i === 2) { await say('marcus', 'Boleh banget. Lebih cepat tanya daripada tersesat dua jam.'); S.indep = cl(S.indep - 2); fx({ focus: 12, mood: 4 }); toast('Focus +12, Kemandirian -2'); }
  await say('sarah', 'Oke, bubar. Papan Linear ada di dinding dekat meja frontend.'); addMin(Math.max(4, 560 - S.t));
}
async function client() {
  P.x = 6.5 * 16; P.y = 7.6 * 16; P.dir = 1; P.pose = 'duduk';
  const o = OUTFITS[S.outfit].rapi - (S.wet === S.day ? 1 : 0); let s = o; await say('tini', o >= 2 ? 'Wah, batiknya bagus. Jadi enak ngobrolnya.' : o === 1 ? 'Rapi sekali anak magangnya. Silakan, silakan.' : 'Oh, ini yang pegang situs saya? Santai sekali ya penampilannya.');
  await say('tini', 'Begini. Tombol pesannya dibikin lebih pop ya. Tapi tetap elegan.'); let i = await ask('tini', 'Ngerti kan maksud saya?', ['Pop seperti apa, Bu? Boleh kasih contoh yang Ibu suka?', 'Siap Bu, saya bikin neon berkedip.', 'Itu dua hal yang berlawanan, Bu.']);
  if (i === 0) { s += 2; await say('tini', 'Nah, pertanyaan bagus. Seperti nasi kuning saya: warnanya bikin orang menoleh, tapi piringnya bersih. Nggak ramai.'); } else if (i === 1) { s -= 1; await say('tini', 'Aduh, jangan. Ini warung makan, bukan karaoke.'); } else await say('tini', 'Hmm. Ya memang. Makanya saya bayar kalian.');
  await ask('priya', 'Aku buka Figma-nya. Kamu geser, Bu Tini lihat langsung.'); const f = await figma(); s += f.s; const bonus = s >= 8 ? 250000 : s >= 5 ? 125000 : 0; S.spec = { ...f.spec, s, bonus };
  await say('tini', s >= 8 ? 'Nah! Ini. Kalau pelanggan saya lihat ini, langsung lapar.' : s >= 5 ? 'Bagus. Belum sampai deg-degan, tapi saya suka.' : 'Ya sudah, boleh dicoba. Nanti kita lihat pelanggan bilang apa.'); if (s >= 8) S.flags.testi = 1; rep(s >= 8 ? 6 : s >= 5 ? 3 : -2); S.skill.css += 3; addMin(45); await say('marcus', 'Angkanya sudah kutulis di tiket. Ngodingnya harus persis, soalnya beliau hafal.'); toast(bonus ? `Bonus ${rp(bonus)} cair setelah tiketnya di-merge.` : 'Tidak ada bonus kali ini, tapi tiketnya jalan.');
}
function figma() {
  const C = [['#F2A51E', '#2B2320', 3, 'Kunyit'], ['#D93A2B', '#FFFFFF', 2, 'Sambal'], ['#7A1F2B', '#FFFFFF', 1, 'Marun'], ['#2F6B4F', '#FFFFFF', 2, 'Daun pisang'], ['#FF2BD6', '#FFFFFF', -2, 'Neon'], ['#B8B8B8', '#FFFFFF', -2, 'Abu']], Pd = [['8px 16px', 'Rapat', 0], ['14px 28px', 'Lega', 2], ['20px 48px', 'Sangat lebar', 0]], Rd = [['0px', 'Kotak', 0], ['10px', 'Halus', 2], ['999px', 'Bulat penuh', 1]]; let c = 5, a = 0, r = 0;
  return new Promise(res => {
    const p = modal(`<h2>Figma: tombol pesan</h2><p>Petunjuk Bu Tini: bikin menoleh, tapi nggak ramai.</p><div class="fig"><div class="art"><button type="button" id="fb" style="border:0;font:600 17px Figtree,sans-serif">Pesan Sekarang</button></div><div><fieldset><legend>Warna</legend><div class="sw">${C.map((x, i) => `<button data-c="${i}" aria-label="${x[3]}" style="background:${x[0]}"></button>`).join('')}</div></fieldset><fieldset><legend>Jarak dalam</legend><div class="sw">${Pd.map((x, i) => `<button class="t" data-a="${i}">${x[1]}</button>`).join('')}</div></fieldset><fieldset><legend>Sudut</legend><div class="sw">${Rd.map((x, i) => `<button class="t" data-r="${i}">${x[1]}</button>`).join('')}</div></fieldset><p id="fsay" style="min-height:48px"></p></div></div><div class="foot"><button class="btn main" id="fok">Tunjukkan ke Bu Tini</button></div>`, true);
    const up = () => { const b = $('fb'); Object.assign(b.style, { background: C[c][0], color: C[c][1], padding: Pd[a][0], borderRadius: Rd[r][0] }); p.querySelectorAll('.sw button').forEach(x => x.setAttribute('aria-pressed', x.dataset.c == c || x.dataset.a == a || x.dataset.r == r)); const s = C[c][2] + Pd[a][2] + Rd[r][2]; $('fsay').textContent = 'Bu Tini: ' + (C[c][2] < 0 ? (c === 4 ? '"Silau, Nak."' : '"Itu masih kelihatan mati."') : a === 2 ? '"Kok makan tempat ya tombolnya."' : s >= 6 ? '"Eh, ini kok enak dilihat."' : '"Hmm, lumayan. Ada pilihan lain?"'); };
    p.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { c = +b.dataset.c; up(); }); p.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { a = +b.dataset.a; up(); }); p.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { r = +b.dataset.r; up(); });
    up(); $('fok').onclick = () => { closeModal(); res({ s: C[c][2] + Pd[a][2] + Rd[r][2], spec: { bg: C[c][0], fg: C[c][1], pad: Pd[a][0], rad: Rd[r][0] } }); };
  });
}

/* ---------- NPC ---------- */
async function talk(id) {
  if (id === 'polisi') { await polisi(1); npcs = npcs.filter(n => n.id !== 'polisi'); return; } if (id === 'bukos') { await bukos(); return; } if (MAPS[S.map].wisata) { await say(id, acakDari(TEMANKATA[id] || TEMANKATA.reza)); if (!S.today['wis' + id]) { S.today['wis' + id] = 1; akrab(id, 7); fx({ mood: 8 }); toast('Kalian makin akrab. Mood +8'); } return; }
  const k = 'c' + id, first = !S.today[k]; if (id === 'tini') { P.dir = 1; await rapat(); return; }
  if (id === 'sarah' && S.done.length >= 6 && !S.contract) { await finale(); return; }
  if (id === 'sarah' && bab2Beres() && !S.bab3) { await finale2(); return; }
  if (first) { S.today[k] = 1; akrab(id, S.inv.parfum ? 7 : 4); await say(id, CHAT[id][(S.day + id.length) % CHAT[id].length]); fx({ mood: 4 }); rep(.5); if (['diego', 'priya', 'marcus'].includes(id) && !S.today.kuis) { const i = await ask(id, id === 'marcus' ? 'Mumpung ketemu, mau kuis kilat?' : id === 'diego' ? 'Eh, bantu lihat kode ini sebentar dong.' : 'Boleh minta pendapatmu sebentar?', ['Boleh', 'Nanti ya']); if (!i) { S.today.kuis = 1; const ks = { diego: 'js', priya: 'css', marcus: 'git' }[id], p = QUIZ.filter(q => q.k === ks), ok = await one(p[(S.day + S.seed) % p.length], id); if (ok) { S.skill[ks] += 2; rep(2); toast(`Skill ${ks.toUpperCase()} +2, Reputasi +2`); } } } return; }
  if (id === 'marcus' && TK()) { const s = steps(TK()).find(x => !x.done), i = await ask('marcus', 'Macet di mana?', ['Langkah berikutnya apa ya?', 'Nggak apa-apa, cuma lewat']); if (!i) { S.tk.hint = s.t; S.tk.helped = (S.tk.helped || 0) + 1; S.indep = cl(S.indep - 3); await say('marcus', `${s.t}. ${s.why.replace(/<[^>]+>/g, '')}`, ...(s.cmd ? [`Perintahnya: ${s.cmd}`] : [])); toast('Kemandirian -3'); } return; }
  if (SIFAT[id] && relasi(id) !== undefined && !S.today['tr' + id]) { const i = await ask(id, relasi(id) > 55 ? `Ada apa, ${S.name}?` : 'Ya?', ['Traktir kopi susu, Rp12.000', 'Cuma mau menyapa']); if (!i) { if (S.money < 12000) { toast('Uangnya kurang.', 'bad'); return; } S.today['tr' + id] = 1; pay(12000, 'Kopi buat ' + NPCS[id].nm); akrab(id, 9); fx({ mood: 5 }); await say(id, { sarah: 'Kamu tahu cara membuat manajer kooperatif.', marcus: 'Wah. Review berikutnya kudahulukan.', diego: 'Kamu baru saja naik jadi teman favoritku.', priya: 'Manisnya pas! Makasih banyak.', ratna: 'Ini bukan gratifikasi kan ya? Terima kasih.' }[id]); return; } }
  await say(id, { sarah: 'Fokus satu tiket dulu. Yang lain bisa menunggu.', marcus: 'Kalau belum ada tiket, papan Linear di dinding sana.', diego: 'Aku lagi bicara sama server. Dia nggak jawab.', priya: 'Aku lagi geser dua piksel. Ini penting.', ratna: S.late ? `Catatan telatmu ${S.late} kali. Kita jaga ya.` : 'Belum pernah telat. Saya catat itu juga.' }[id]);
}
async function finale() {
  const g = S.rep >= 72 ? 2 : S.rep >= 52 ? 1 : 0; await say('sarah', 'Duduk. Tenang, ini bukan kabar buruk.', 'Enam tiket. Dari yang belum bisa cd ke folder, sampai membereskan konflik dengan Diego.', S.clean >= 4 ? `${S.clean} PR-mu lolos sekali review. Marcus jarang sekali memuji, dan minggu ini dia memujimu.` : 'PR-mu sering bolak-balik, tapi kamu selalu membaca komentarnya. Itu yang kucari.', S.late > 1 ? 'Soal telat, tolong diperbaiki. Bu Ratna punya spreadsheet khusus.' : 'Dan kamu datang tepat waktu. Kedengarannya sepele, tapi tidak.', S.indep >= 60 ? 'Kamu mencoba sendiri dulu sebelum bertanya. Pas.' : 'Jangan ragu mencoba sendiri dulu, baru tanya. Kamu lebih bisa dari yang kamu kira.');
  await say('ratna', 'Ini kontraknya. Junior Frontend. Dibaca dulu, baru tanda tangan.'); S.contract = S.day; rep(5); fx({ mood: 40 }); Snd.play('win'); msg('marcus', 'Selamat, Junior. Sekarang giliranmu yang ditanya anak magang berikutnya.');
  modal(`<h2>Bab 1 selesai</h2><p>${esc(S.name)} resmi menjadi Junior Frontend di Loopwork Indonesia.</p><div class="slip"><div class="kv"><span>Gaji lama</span><b>Rp1.500.000</b><span>Gaji baru</span><b>Rp6.000.000</b><span>Tiket selesai</span><b>${S.done.length}</b><span>PR lolos sekali review</span><b>${S.clean} dari 5</b><span>Jam ngoding</span><b>${S.hours.toFixed(1)}</b><span>Freelance malam</span><b>${S.freel}</b><span>Telat</span><b>${S.late} kali</b><span>Uang tersisa</span><b>${rp(S.money)}</b></div></div>${S.flags.testi ? '<p>Testimoni Bu Tini: "Tombolnya bikin lapar. Anaknya sopan."</p>' : ''}<p>${['Kontraknya percobaan tiga bulan. Masih ada yang harus dibuktikan.', 'Tim senang kamu tinggal.', 'Tim berebut mau satu pod denganmu.'][g]} Bab 2 dimulai besok: situs Bu Tini belajar JavaScript. Kamar AC di Bu Kos juga sekarang terbuka.</p>`);
}
async function finale2() {
  await say('sarah', 'Aku baru buka situs Bu Tini dari HP. Aku cari "soto", kupencet Tambah, dan angkanya naik.', 'Waktu kamu datang, tombolnya cuma gambar abu-abu.'); await say('tini', 'Halo, ini Bu Tini lewat telepon Sarah. Pesanan online saya sekarang lebih banyak dari yang datang ke warung. Kamu harus makan di sini, gratis, seumur hidup.'); await say('sarah', 'Bu Ratna sudah menyiapkan suratnya. Kata "Junior"-nya dihapus.'); S.bab3 = S.day; rep(8); fx({ mood: 40 }); Snd.play('win'); earn(3000000, 'Bonus kenaikan jabatan');
  modal(`<h2>Bab 2 selesai</h2><p>${esc(S.name)} sekarang Frontend Engineer di Loopwork Indonesia.</p><div class="slip"><div class="kv"><span>Gaji baru</span><b>Rp11.000.000</b><span>Tugas kode selesai</span><b>${S.lab || 0}</b><span>Skill JavaScript</span><b>${Math.round(S.skill.js)}</b><span>Bakat terbuka</span><b>${(S.bakat || []).length} dari ${BAKAT.length}</b><span>Uang</span><b>${rp(S.money)}</b></div></div><p>Papan Linear tetap terisi: jenis tugasnya berganti terus dan tingkatnya naik. Bab 3 belum dibuat.</p>`);
}

/* ---------- Perjalanan ---------- */
async function arrive() {
  if (S.today.office) return; S.today.office = 1;
  if (S.t > 541) { S.late++; S.today.telat = 1; rep(-5); S.today.standup = S.t > 565 ? 1 : 0; await say('ratna', `Pukul ${clock(S.t)}. Kita mulai jam 09.00, ${S.name}.`, S.late % 3 === 0 ? 'Ini yang ketiga. Saya potong lima puluh ribu sesuai aturan.' : 'Saya catat dulu ya. Besok berangkat lebih pagi.'); if (S.late % 3 === 0) pay(50000, 'Potongan telat'); toast('Telat. Reputasi -5', 'bad'); }
  if (!S.flags.hi) { S.flags.hi = 1; await say('ratna', `Kamu ${S.name}, ya? Selamat datang. Kartu akses sudah aktif, mejamu di area karpet biru, sebelah kiri.`, 'Standup jam 09.00 di ruang meeting. Kalau butuh kopi, pantry di kanan bawah. Gratis, tapi jangan dihabiskan.'); }
  checkReview();
}

/* ---------- Peta dan gerak ---------- */
function setMap(id, x, y, dir) { S.map = id; P.x = x * 16; P.y = y * 16; P.dir = dir; P.pose = ''; snap(); near = null; hud(); }
const go2 = (id, x, y, d) => run(async () => { Snd.play('door'); await fade('', () => setMap(id, x, y, d)); });
let draf = JSON.parse(JSON.stringify(CUS0[0]));
const spek = () => { const c = S ? S.cus : draf, o = S ? S.outfit : 'kaos'; return { ...c, top: o, topc: c.tc[o] || OUTFITS[o].shirt, hij: c.hair === 'hijab' || c.hair === 'pashmina' ? 1 : 0 }; };
const GAYA = { cepak: 'short', pendek: 'short', belah: 'short', quiff: 'short', undercut: 'short', poni: 'short', keriting: 'curly', afro: 'curly', gondrong: 'long', bob: 'long', panjang: 'long', kuncir: 'long', kepang: 'long', cepol: 'bun', hijab: 'hijab', pashmina: 'hijab' };
const gaya2 = c => ({ skin: c.skin, eye: c.eye, hair: c.hcol, style: c.hair, shirt: c.topc, pants: c.botc || '#33456b', glasses: c.glass && c.glass !== '-' ? c.glass : '', beard: c.beard && c.beard !== '-' ? c.beard : '', top: c.top, bot: c.bot, hat: c.hat, hatc: c.hatc, bag: c.bag, bagc: c.bagc, shoe: c.shoe, sablon: c.sablon, fem: c.fem, tinggi: c.tinggi, build: c.build, jam: c.jam });
const layar = (x, h, z) => [(x * 16 - cam.x) * sc, (z * 16 - h * 14 - cam.y) * sc];
const deko = () => ({ motor: '#e8435a', helm: '#f4c430', ...(S?.deco || {}) });
const me = () => gaya2(spek());
const wajah = (cv, who) => portrait(cv, who === 'kamu' ? me() : NPCS[who]);
const keys = {}; let stick = { x: 0, y: 0 };
const free = () => playing && S && !busy && !Lap.on && !modalOn() && !trip;
function hits(x, y) { const m = MAPS[S.map]; for (const [a, b] of [[-4, -4], [4, -4], [-4, 1], [4, 1]]) if (!walk(m, Math.floor((x + a) / 16), Math.floor((y + b) / 16))) return true; return false; }
function move(d) {
  let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x, y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0) + stick.y; const l = Math.hypot(x, y); if (l < .2) { P.fr = 0; return; } if (l > 1) { x /= l; y /= l; }
  P.pose = ''; const v = (S.energy < 12 ? 48 : 76) * d; P.dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? 3 : 2) : y > 0 ? 0 : 1; if (!hits(P.x + x * v, P.y)) P.x += x * v; if (!hits(P.x, P.y + y * v)) P.y += y * v; const o = P.ft | 0; P.ft += d * 9; if ((P.ft | 0) !== o && (P.ft | 0) % 2) Snd.play('step'); P.fr = (P.ft | 0) % 4;
}
function find() {
  let best = null, bd = 1e9; for (const o of MAPS[S.map].objs) if (o.act && !(o.milik && !S.deco.own[o.milik])) { const x0 = o.x * 16, y0 = o.y * 16, cx = Math.max(x0, Math.min(P.x, x0 + o.w * 16)), cy = Math.max(y0, Math.min(P.y, y0 + o.h * 16)), d = Math.hypot(P.x - cx, P.y - cy); if (d < 17 && d < bd) { bd = d; best = { g: [o.x + o.w / 2, MAPS[S.map].toko && !o.t ? 2.35 : { lemari: 2.4, tidur: 1, linear: 2.4, figma: 2.7, rapat: 1.5, kucing: .8, bangku: 1.3, cilok: 2.6, halte: 2.5 }[o.act] || 1.45, MAPS[S.map].toko && !o.t ? 7.2 : o.y + o.h / 2], lb: o.lb, x: x0 + o.w * 8, y: o.t ? y0 - 12 : y0 - (MAPS[S.map].toko ? 26 : 4), go: () => ACT[o.act](o) }; } }
  for (const n of npcs) { if (n.dalam || n.id === 'polisi') continue; if (n.id === 'warga') { const d = Math.hypot(P.x - n.x, P.y - n.y); if (d < 18 && d < bd - 4 && n.cd < 12) { bd = d; best = { g: [n.x / 16, 2, n.y / 16], lb: 'Sapa', x: n.x, y: n.y - 26, go: () => { n.cd = 16; n.lihat = P; if (n.sampai) n.act.s += 3; ucap(n, acakDari(KATA[n.act.k] || KATA.lewat), 3.2); if ((S.today.sapa = (S.today.sapa || 0) + 1) <= 4) fx({ mood: 2 }); } }; } continue; } const d = Math.hypot(P.x - n.x, P.y - n.y) - (n.pose === 'ketik' ? 16 : 4); if (d < 22 && d < bd) { bd = d; best = { g: [n.x / 16, n.pose === 'ketik' ? 1.6 : 2, n.y / 16], lb: 'Ngobrol dengan ' + NPCS[n.id].nm, x: n.x, y: n.y - 26, go: () => { n.lihat = P; if (n.pose !== 'ketik' && !n.jalan) n.dir = Math.abs(P.x - n.x) > Math.abs(P.y - n.y) ? (P.x > n.x ? 3 : 2) : P.y > n.y ? 0 : 1; run(() => talk(n.id)); } }; } }
  return best;
}
async function bukos() {
  if (!S.contract || S.kos >= 2) { await say('bukos', CHAT.bukos[S.day % (S.contract ? 4 : 2)]); return; } const n = KOS[S.kos + 1], i = await ask('bukos', S.kos ? `Ada apartemen studio punya adik Ibu. ${rp(n.rent)} sebulan, laut kelihatan sedikit kalau jinjit.` : `Kamar AC di lantai dua kosong. ${rp(n.rent)} sebulan. Uang pindah Rp300.000.`, ['Ambil', 'Pikir-pikir dulu']); if (i) return; if (S.money < 300000) { await say('bukos', 'Uangnya dikumpulkan dulu saja, Nak.'); return; } pay(300000, 'Uang pindah'); S.kos++; delete bg.kos; Snd.play('win'); toast(`Pindah ke ${n.nm.toLowerCase()}. Tidur dan Focus pagi membaik.`);
}

/* ---------- Gambar ---------- */
const nightAmt = () => { const t = S ? S.t : 1080; return t < 330 || t > 1140 ? 1 : t < 390 ? (390 - t) / 60 : t > 1050 ? (t - 1050) / 90 : 0; };
function tint(t) { const K = [[0, '#4d5196'], [330, '#6a64a0'], [375, '#f3b79c'], [450, '#ffe9cf'], [540, '#ffffff'], [960, '#ffffff'], [1050, '#ffcf98'], [1095, '#d58ea0'], [1150, '#6f67ac'], [1440, '#4d5196']]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return mix(K[i - 1][1], K[i][1], (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); return '#4d5196'; }
let W = 0, H = 0, sc = 3, cam = { x: 0, y: 0 }, cars = [{ x: 200, v: 46, k: 0 }, { x: 620, v: 58, k: 2 }, { x: 900, v: -52, k: 1 }, { x: 380, v: -44, k: 3 }], drops = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .6 + Math.random() * .6]);
function size(mapw, maph) { const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); let s = Math.max(2, Math.min(Math.floor(h / 208), Math.floor(w / 270) || 2)); if (mapw) s = Math.max(s, Math.min(6, Math.floor(Math.min(w / mapw, h / maph)))); const nw = Math.ceil(w / s), nh = Math.ceil(h / s); if (nw !== W || nh !== H) { W = nw; H = nh; cv.width = W; cv.height = H; } sc = s; cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; G.imageSmoothingEnabled = false; }
function glow(x, y, r, a, c = '255,214,140') { const g = G.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); G.fillStyle = g; G.fillRect(x - r, y - r, r * 2, r * 2); }
function world(t, title) {
  const id = title ? 'jalan' : S.map, m = MAPS[id], mw = m.w * 16, mh = m.h * 16, LR = m.toko || m.wisata; if (id === 'apart') { const k = [S.kos, S.deco.cat, S.deco.lantai].join(); if (bg.ka !== k) { bg.ka = k; delete bg.apart; } for (const o of m.objs) if (o.milik && !o.flat) for (let j = o.y; j < o.y + o.h; j++) for (let i = o.x; i < o.x + o.w; i++) m.grid[j * m.w + i] = S.deco.own[o.milik] ? 1 : 0; } size(id === 'kos' ? mw + 16 : 0, id === 'kos' ? mh + 16 : 0); if (id === 'kos') { const k = [S.kos, S.deco.cat, S.deco.lantai].join(); if (bg.kk !== k) { bg.kk = k; delete bg.kos; } for (const o of m.objs) if (o.milik && !o.flat) m.grid[o.y * m.w + o.x] = S.deco.own[o.milik] ? 1 : 0; } if (!bg[id]) bg[id] = buildBg(id);
  const cx = title ? 120 + (calm ? 0 : t * 9 % 600) : P.x, cy = title ? 100 : P.y - 8; const cl2 = (v, a, b) => b < a ? (a + b) / 2 : Math.max(a, Math.min(b, v)); cam.x = Math.round(cl2(cx - W / 2, 0, mw - W)); cam.y = Math.round(cl2(cy - H / 2, 0, mh - H)); if (LR && mh < H) cam.y = Math.round((mh - H) * .55); if (!title && modalOn()) { const p = $('modal').firstChild; if (p.classList.contains('sisi')) { const r = p.getBoundingClientRect(); if (r.width < innerWidth * .7) cam.x += Math.round(r.width / 2 / sc); else cam.y += Math.round(r.height / 2 / sc); } }
  G.setTransform(1, 0, 0, 1, 0, 0); B(G, m.toko ? '#9ed3dc' : id === 'kos' ? '#4b3150' : '#4b3150', 0, 0, W, H); if (LR) { B(G, { pantai: '#f6dfa8', pasar: '#7d687c' }[id] || '#6fae68', 0, H * .6, W, H); } G.translate(-cam.x, -cam.y); G.drawImage(bg[id], 0, 0); if (m.wisata) langitWisata(id, G, t);
  const L = []; for (const o of m.objs) if (o.t && !(o.milik && !S.deco.own[o.milik])) { if (o.flat) OBJ[o.t](G, o.x * 16, o.y * 16, o, t); else L.push([(o.y + o.h) * 16, () => OBJ[o.t](G, o.x * 16, o.y * 16, o, t)]); }
  if (m.toko) { for (const c of cars) { const y = c.v > 0 ? 202 : 168; if (c.x > cam.x - 50 && c.x < cam.x + W + 50) L.push([y, () => c.k === 0 ? drawAngkot(G, c.x, y) : drawMobil(G, c.x, y, ['', '#e8435a', '#f4c430', '#e4eef0'][c.k], c.v < 0)]); }  if (S?.inv?.mobil && !title && id === luarRumah()) L.push([125, () => drawMobil(G, 38, 125, '#f4f6f8')]); if (S?.inv?.motor && (title || id === luarRumah())) L.push([124, () => drawMotor(G, 126, 124, deko().motor)]); if (title) WARGA.slice(0, 6).forEach((c, i) => { const v = i % 2 ? 1 : -1, x = (((i * 190 + (calm ? 0 : t * (19 + i * 2) * v)) % 1100) + 1100) % 1100, y = i % 3 ? 132 + i : 216; L.push([y, () => drawChar(G, gaya2(c), x, y, v > 0 ? 3 : 2, calm ? 0 : (t * 6 + i | 0) % 4)]); }); if (!title && id === 'jalan' && S.heat >= 35) { const x = (t * 62) % 1240 - 80; L.push([201, () => { drawMobil(G, x, 201, '#f4f6f8'); B(G, '#33405a', x - 20, 191, 40, 2); const f = (t * 6 | 0) % 2; B(G, INK, x - 5, 175, 12, 4); B(G, f ? '#ff3a3a' : '#7a2030', x - 4, 176, 5, 2); B(G, f ? '#20307a' : '#4a8aff', x + 1, 176, 5, 2); }]); } }
  for (const n of title ? [] : npcs) if (!n.dalam) L.push([n.y, () => drawChar(G, n.c ? n.L ||= gaya2(n.c) : NPCS[n.id], n.x, n.y, n.lihat && !n.jalan && n.pose !== 'ketik' && n.pose !== 'duduk' && n.act?.k !== 'kerja' ? arah4(n.lihat.x - n.x, n.lihat.y - n.y) : n.dir, n.fr, n.jalan || n.pose === 'jalan' ? '' : n.pose, t, n.payung)]);
  if (!title) L.push([P.y, () => drawChar(G, me(), P.x, P.y, P.dir, P.pose === 'ketik' ? (t * 5 | 0) % 2 : P.fr, P.pose, t)]); L.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  const T = title ? 1088 : S.t, nt = title ? .55 : nightAmt(), out = !!LR; G.globalCompositeOperation = 'multiply'; G.fillStyle = out ? tint(T) : mix(tint(T), '#ffffff', id === 'kantor' ? .86 : .5); G.fillRect(cam.x, cam.y, W, H); if (out && !title && S.rain && S.t < 660) { G.fillStyle = '#b9c3d2'; G.fillRect(cam.x, cam.y, W, H); } G.globalCompositeOperation = 'lighter';
  if (nt > .05) for (const [x, y, r] of m.lights) glow(x * 16, y * 16, r * 1.5, (id === 'kos' && (S.deco.led || S.deco.own.lampu) ? .22 : m.wisata || id === 'apart' ? .28 : .5) * nt); if (id === 'kos') { const o = S.deco.own; if (o.lampu) glow(24, 20, 50, .1 + .2 * nt, '255,196,110'); if (o.dinding) glow(146, 22, 28, .1 + .14 * nt, '255,110,170'); if (S.deco.led) { const h = S.deco.led, k = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(); for (const x of [50, 104, 158]) glow(x, 6, 58, .07 + .13 * nt, k); G.fillStyle = h; G.fillRect(16, 3, 176, 1); } } if (id === 'kos' && nt < .5 && !S.rain) { G.fillStyle = `rgba(255,226,160,${.17 * (1 - nt * 2)})`; G.beginPath(); G.moveTo(36, 24); G.lineTo(66, 24); G.lineTo(110, 112); G.lineTo(62, 112); G.fill(); } G.globalCompositeOperation = 'source-over';
  if (out && !title && S.rain && S.t < 660) rain(t);
  if (!title && free()) { const g = goal().at; if (g) { const y = g.y * 16 - 30 + Math.round(Math.sin(t * 5) * 2), x = Math.round(Math.max(cam.x + 8, Math.min(cam.x + W - 8, g.x * 16))), off = x !== Math.round(g.x * 16); if (off) { const r = g.x * 16 > x, yy = Math.round(P.y - 40); for (let i = 0; i < 5; i++) { B(G, INK, x + (r ? -i : i) - 1, yy - i - 1, 3, i * 2 + 3); } for (let i = 0; i < 5; i++) B(G, '#f4c430', x + (r ? -i : i), yy - i, 1, i * 2 + 1); } else { for (let i = 0; i < 6; i++) B(G, INK, x - 6 + i, y + i - 1, 13 - i * 2, 3); for (let i = 0; i < 5; i++) B(G, '#f4c430', x - 4 + i, y + i, 9 - i * 2, 1); } } }
}
function rain(t) { G.fillStyle = 'rgba(214,232,244,.6)'; for (const [a, b, v] of drops) { const y = (b + t * v * 1.7) % 1 * H, x = ((a - t * .12 * v) % 1 + 1) % 1 * W; G.fillRect(cam.x + x | 0, cam.y + y | 0, 1, 5); } }
function drawTrip(t, d) {
  const T = trip; size(); cam.x = cam.y = 0; const sp = busy && T.pause ? 0 : { angkot: 92, motor: 140, ojol: 165, mobil: 175 }[T.m]; T.x += sp * d; G.setTransform(1, 0, 0, 1, 0, T.shake > 0 ? Math.round(Math.sin(t * 60) * 2) : 0); T.shake -= d;
  const hz = Math.round(H * .56), sky = mix('#8fd3ea', '#2f2f6e', nightAmt()); B(G, T.wet ? '#8fa5b3' : sky, 0, -4, W, H + 8); if (!T.wet) B(G, mix(S.t < 720 ? '#ffd9a8' : '#ff9f7a', sky, S.t < 720 ? .35 : .2), 0, hz - 46, W, 46); if (!T.wet) { const sx = W * .72, c = S.t < 1080 ? '#fff0c0' : '#fffaf0'; B(G, c, sx - 9, 34, 18, 12); B(G, c, sx - 6, 31, 12, 18); }
  const lay = (k, f, w) => { const o = T.x * k; for (let i = Math.floor(o / w); i < (o + W) / w + 1; i++) f(Math.round(i * w - o), i, n => Math.abs(Math.sin(i * 12.99 + n * 78.2)) * 1e3 % 1); }, nt = nightAmt();
  lay(.12, (x, i, r) => { const h = 30 + r(1) * 46; B(G, mix('#7fb0c4', '#3b3a7a', nt), x, hz - h, 27, h); for (let a = 0; a < h / 8 - 1; a++) for (let b = 0; b < 3; b++) if (r(a * 3 + b) > .5) B(G, nt > .3 ? '#ffe3a0' : '#a5cddb', x + 4 + b * 7, hz - h + 5 + a * 8, 3, 3); }, 28);
  lay(.45, (x, i, r) => { const c = ['#f2b8a0', '#7fc4a4', '#f4d58a', '#ef9fb0', '#93b4d8', '#c9c2b4'][Math.abs(i) % 6], h = 44 + r(2) * 22 | 0, w = 58; B(G, INK, x - 1, hz - h - 1, w + 2, h + 8); B(G, c, x, hz - h, w, h + 6); B(G, dk(c, .3), x - 2, hz - h, w + 4, 6); for (let a = 0; a < 3; a++) { B(G, INK, x + 6 + a * 17, hz - h + 12, 11, 11); B(G, nt > .3 && r(a) > .4 ? '#ffe3a0' : '#bfe9f2', x + 7 + a * 17, hz - h + 13, 9, 9); } for (let a = 0; a < 8; a++) B(G, a % 2 ? '#fffaf0' : ['#e8435a', '#2f8f83', '#3f7fc4'][Math.abs(i) % 3], x + a * 7.3, hz - 18, 8, 6); B(G, dk(c, .4), x + 5, hz - 11, w - 10, 17); }, 62);
  B(G, '#e6cfb4', 0, hz + 4, W, 10); B(G, '#f2e6d0', 0, hz + 14, W, 3); lay(1, (x, i, r) => { if (i % 2) OBJ.pohon(G, x, hz - 2, { f: i % 4 === 1 ? '#ef8fa0' : 0 }, t); else OBJ.lampu(G, x, hz - 2); }, 90);
  const rh = Math.min(96, H - hz - 40); B(G, '#6b6678', 0, hz + 17, W, rh); B(G, '#4e495c', 0, hz + 17, W, 3); lay(1, x => B(G, '#f4e2b0', x, hz + 17 + rh / 2, 16, 2), 34); B(G, '#f2e6d0', 0, hz + 17 + rh, W, 3); B(G, '#e6cfb4', 0, hz + 20 + rh, W, 200); lay(1, x => B(G, '#cdb294', x, hz + 20 + rh, 1, 200), 20); B(G, '#6fae68', 0, hz + 40 + rh, W, 200); if (T.wet) lay(1, (x, i, r) => { B(G, '#8ea3b8', x, hz + 30 + r(1) * (rh - 24), 26, 4); }, 70);
  const ly = l => hz + 17 + rh * (l ? .86 : .42), px = Math.round(W * .36);
  if (T.m === 'motor') { const up = keys.w || keys.arrowup || stick.y < -.4, dn = keys.s || keys.arrowdown || stick.y > .4; if (up) T.lane = 0; if (dn) T.lane = 1; T.ly += (T.lane - T.ly) * Math.min(1, d * 9); if (sp && (T.nh = (T.nh || 1.2) - d) < 0) { T.nh = .9 + Math.random() * .8; T.holes.push({ x: W + 20, l: Math.random() * 2 | 0 }); } T.holes.forEach(h => { h.x -= sp * d; B(G, '#3b3547', h.x, ly(h.l) - 5, 22, 6); B(G, '#4e495c', h.x + 3, ly(h.l) - 6, 15, 2); if (!h.h && h.x < px + 8 && h.x > px - 24 && Math.abs(T.ly - h.l) < .4) { h.h = 1; T.shake = .3; T.hit++; fx({ energy: -2, mood: -3 }); Snd.play('no'); } }); T.holes = T.holes.filter(h => h.x > -30); } else T.ly = .7;
  const bob = sp && Math.sin(t * 16) > .6 ? 1 : 0, vy = Math.round(hz + 17 + rh * (.42 + .44 * T.ly)) - bob, big = Math.min(2, H / 210 | 0 || 1); G.save(); G.translate(px, vy); G.scale(big, big);
  if (T.m === 'mobil') drawMobil(G, 0, 0, '#f4f6f8'); else if (T.m === 'angkot') { drawAngkot(G, 0, 0); G.save(); G.beginPath(); G.rect(-10, -26, 11, 9); G.clip(); G.drawImage(sprite(me(), 0, 0), -14, -30); G.restore(); } else if (T.m === 'motor') drawMotor(G, 0, 0, deko().motor, { ...me(), hat: '-', helm: deko().helm }); else { G.save(); G.translate(-7, 0); G.drawImage(sprite(me(), 3, 0), 0, 1, 20, 20, -11, -32, 20, 20); G.restore(); drawMotor(G, 3, 0, '#3f8f6b', { skin: '#c88a5a', hair: '#211715', style: 'short', shirt: '#2f8f4a', pants: '#333a55', helm: '#2f8f4a' }); } G.restore();
  G.globalCompositeOperation = 'multiply'; G.fillStyle = mix(tint(S.t), '#ffffff', .35); G.fillRect(0, -4, W, H + 8); G.globalCompositeOperation = 'source-over'; if (T.wet) rain(t);
  tripMaju(sp, d);
}
function tripMaju(sp, d) { const T = trip;
  if (sp) { T.p += d / 9; S.t = T.t0 + T.min * Math.min(1, T.p); hud(); $('goaltext').textContent = T.to === luarRumah() ? 'Perjalanan pulang' : `Perjalanan ke ${NAMA[T.to]}`; if (T.e && !T.ev && T.p > .42) { T.ev = 1; T.pause = 1; S.flags['ev' + T.e.id] = 1; (async () => { const i = await ask(...T.e.q, T.e.o.map(o => o[0])); const r = T.e.o[i][1](); await say('kamu', r); $('dlg').hidden = true; T.pause = 0; })(); } if (T.p >= 1 && !T.fin) { T.fin = 1; T.done(); } }
}
let lastT = 0, saveT = 0;
function frame(ms) {
  requestAnimationFrame(frame); if (!playing || modalOn()) pratinjau(); const t = ms / 1000, d = Math.min(.05, t - lastT || .016); lastT = t;
  if (!playing) { for (const c of cars) { c.x += c.v * d; if (c.x > 1120) c.x = -70; if (c.x < -80) c.x = 1110; } world(t, true); Snd.music('malam'); return; } if (!S) return;
  if (free()) { move(d); addMin(d * 1.05); if (S) checkReview(); near = find(); if ((saveT += d) > 15) { saveT = 0; save(); } } else if (Lap.on && !busy) { addMin(d * .32); checkReview(); near = null; } else near = null;
  if (trip) drawTrip(t, d); else { if (!Lap.on) { npcTick(d); if (0) for (const c of cars) { const y = c.v > 0 ? 202 : 168, ah = (P.x - c.x) * Math.sign(c.v); if (!(ah > 0 && ah < 60 && Math.abs(P.y - y + 4) < 18)) c.x += 0; } world(t); } }
  if (S) { balonTick(d); laguRumahTick(); } const p = $('prompt'); if (near) { p.hidden = false; p.textContent = (document.body.classList.contains('touch') ? '' : 'E  ') + near.lb; const q = [(near.x - cam.x) * sc, (near.y - cam.y) * sc]; p.style.transform = `translate(calc(${Math.round(Math.max(90, Math.min(innerWidth - 90, q[0])))}px - 50%), ${Math.max(6, Math.round(q[1]) - 38)}px)`; } else p.hidden = true;
  Snd.music(trip ? 'trip' : Lap.on ? 'laptop' : S.map === 'kantor' ? 'kantor' : MAPS[S.map].wisata || S.map === 'apart' ? S.map : S.t > 1125 ? 'malam' : S.map);
  $('stick').hidden = !(document.body.classList.contains('touch') && (free() || trip));
}

/* ---------- Masukan ---------- */
addEventListener('keydown', e => {
  if (!playing) return; const k = e.key.toLowerCase(); if (Lap.on && $('dlg').hidden) { Lap.key(e); if (k === 'escape' && !busy) Lap.close(); return; } if (/^(input|textarea)$/i.test(e.target.tagName)) return;
  if (!$('dlg').hidden && dres) { if (k >= '1' && k <= '9') { dres(+k - 1); e.preventDefault(); } else if ((k === 'e' || k === 'enter' || k === ' ') && !e.repeat && $('dlg').querySelector('.next')) { dres(0); e.preventDefault(); } return; }
  if (modalOn()) { if (k === 'escape' && !$('modal').dataset.lock) closeModal(); return; } keys[k] = 1; if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if ((k === 'e' || k === 'enter') && !e.repeat && near && free()) { e.preventDefault(); near.go(); } if (k === 'p' && free()) phone(); if (k === 'escape' && free()) menu();
});
addEventListener('keyup', e => { delete keys[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in keys) delete keys[k]; });
$('prompt').onclick = () => near && free() && near.go(); $('bphone').onclick = () => { free() && phone(); $('bphone').blur(); }; $('bmenu').onclick = () => { free() && menu(); };
addEventListener('pointerdown', e => { Snd.start(); if (e.pointerType === 'touch') document.body.classList.add('touch'); }); document.addEventListener('visibilitychange', () => { Snd.pause(document.hidden); if (document.hidden) save(); });
{ const s = $('stick'), k = s.firstChild, mv = e => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 42, y = (e.clientY - r.top - r.height / 2) / 42; const l = Math.max(1, Math.hypot(x, y)); stick = { x: x / l, y: y / l }; k.style.transform = `translate(${stick.x * 30}px,${stick.y * 30}px)`; }, up = () => { stick = { x: 0, y: 0 }; k.style.transform = ''; }; s.onpointerdown = e => { s.setPointerCapture(e.pointerId); mv(e); }; s.onpointermove = e => e.buttons && mv(e); s.onpointerup = s.onpointercancel = up; }
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');

/* ---------- Layar judul ---------- */
function titleOn() {
  $('title').hidden = false; $('hud').hidden = true; $('cont').hidden = !load(); const e = $('buat'), go = t => { pilihan(e, CUS, cusGet(draf), cusSet(draf), t, go); };
  const w = $('looks'); w.innerHTML = ''; CUS0.forEach((c, i) => { const b = document.createElement('button'), k = document.createElement('canvas'); k.width = k.height = 16; b.type = 'button'; b.setAttribute('aria-label', 'Contoh gaya ' + (i + 1)); const o = draf; draf = c; wajah(k, 'kamu'); draf = o; b.append(k); b.onclick = () => { draf = JSON.parse(JSON.stringify(c)); if (e.dataset.tab) go(e.dataset.tab); else pratinjau(); }; w.append(b); }); { const b = document.createElement('button'); b.type = 'button'; b.className = 'ack'; b.textContent = 'Acak'; b.onclick = () => { acak(draf); if (e.dataset.tab) go(e.dataset.tab); }; w.append(b); }
  $('ubah').onclick = () => { const v = e.hidden; e.hidden = !v; $('ubah').textContent = v ? 'Selesai mengubah' : 'Ubah detail karakter'; $('title').classList.toggle('edit', v); if (v) go(e.dataset.tab || 'Rambut'); };
  e.hidden = true; e.dataset.tab = ''; $('ubah').textContent = 'Ubah detail karakter'; $('title').classList.remove('edit');
}
function begin() { playing = true; Snd.start(); Snd.toggle(!!S.snd); $('title').hidden = true; $('hud').hidden = false; document.activeElement?.blur(); bg = {}; Lap.reset(); hud(); }
$('newform').onsubmit = e => { e.preventDefault(); fresh($('nm').value.trim() || 'Raka'); begin(); setMap('kos', 3.6, 4.6, 3); run(() => say('kamu', 'Hari pertama. Kipas masih bunyi, laptop masih panas, dan aku resmi jadi anak magang frontend.', 'Kantor masuk jam 09.00. Sempat sarapan dulu, kalau nggak kelamaan melamun.')); save(); };
$('cont').onclick = () => { const s = load(); if (!s) return; S = s; begin(); P.x = S.px; P.y = S.py; snap(); };
{   const huruf = ['700 40px "Pixelify Sans"', '700 40px "Pixelify Sans"', '700 40px Figtree', '700 40px "JetBrains Mono"'].map(f => document.fonts.load(f).catch(() => 0));
  const siap = new Promise(r => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r()); /* tunggu kota.js, bab2.js, dan media.js */
  siap.then(() => Promise.race([Promise.all(huruf), wait(2500)])).then(() => { titleOn(); $('muat').remove(); requestAnimationFrame(frame); }); }
