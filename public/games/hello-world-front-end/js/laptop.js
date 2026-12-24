/* Laptop: terminal, editor, browser, GitHub, Linear, belajar, dan freelance. */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const APP2 = {}; /* aplikasi tambahan didaftarkan oleh bab2.js dan media.js: [nama, ikon, warna, gambar, tempat] */
const Lap = (() => {
  const el = $('lap'); let where = 'kantor', app = ['term', 'chrome'], tab = 'gh', file = 'index.html', buf = {}, hist = [], cmds = [], ci = 0, running = false, noteOn = false, prTitle = {};
  const APPS = { term: ['Terminal', '>_', '#2a1a2e'], code: ['VS Code', '{ }', '#2b6cb0'], chrome: ['Chrome', '◉', '#d7324a'], belajar: ['Belajar', 'Aa', '#2f8f83'], kerja: ['Freelance', 'Rp', '#8a5a14'] };
  const AP = k => APPS[k] || APP2[k];
  const L = () => S.git.L, split = () => (S.inv.monitor || S.inv.ultra) && innerWidth >= 1080;
  const speed = () => (where === 'kos' ? Math.min(S.inv.macbook ? .4 : S.inv.ram ? .75 : 1.5, S.inv.pc ? [.5, .34, .24, .15][rig('cpu')] : 9) : 1) * (S.focus < 30 ? 1.5 : 1) * (S.energy < 20 ? 1.4 : 1);

  function open(w) {
    where = w; const boleh = k => ['term', 'code', 'chrome'].includes(k) || (where === 'kos' && !APP2[k]) || (APP2[k] && (APP2[k][4] !== 'kos' || where === 'kos')); app = app.map((k, i) => boleh(k) ? k : i ? 'chrome' : 'term'); running = false; document.body.classList.add('inlap');
    if (!hist.length) hist.push({ t: 'Selamat datang di zsh. Ketik help kalau bingung.', c: 'dim' });
    el.hidden = false; const d = [...Object.entries(APPS), ...Object.entries(APP2)].filter(([k]) => boleh(k));
    el.innerHTML = `<div class="mb"><b>${where === 'kantor' ? 'Laptop kantor' : S.inv.pc ? 'PC rakitan' : S.inv.macbook ? 'MacBook Air M1' : 'Laptop pribadi'}</b><span class="hide">${where === 'kos' ? (S.inv.pc && rig('cpu') ? RIG.cpu.t[rig('cpu') - 1][0] : S.inv.macbook || S.inv.pc ? 'mulus' : S.inv.ram ? 'RAM 16GB' : 'RAM 8GB, kipasnya bunyi') : ''}</span><span class="sp"></span><span id="lfo"></span><b id="lclk"></b><button id="lx">${where === 'kantor' ? 'Tutup laptop' : 'Tutup'}</button></div>
    <div class="desk"><div class="win" id="w0"></div><div class="win" id="w1"></div><aside class="note" id="note"></aside></div>
    <div class="dock">${d.map(([k, [n, i, c]]) => `<button data-a="${k}"><i style="background:${c}">${i}</i>${n}</button>`).join('')}<button class="only-s" data-a="note"><i style="background:#b98a00">!</i>Tiket</button></div>`;
    $('lx').onclick = close; el.querySelectorAll('.dock button').forEach(b => b.onclick = () => go(b.dataset.a)); draw();
  }
  function close() { el.hidden = true; el.innerHTML = ''; document.body.classList.remove('inlap'); noteOn = false; save(); if (S.map === 'kantor') { P.pose = ''; } }
  function go(a) { Snd.play('tap'); if (a === 'note') { noteOn = !noteOn; note(); return; } noteOn = false; if (split() && app[1] === a) { note(); return; } app[0] = a; if (split() && a === app[1]) app[1] = 'term'; draw(); }
  function draw() { win(0); const s = split(); if (s && app[0] === app[1]) app[1] = app[0] === 'chrome' ? 'term' : 'chrome'; $('w1').hidden = !s; if (s) win(1); note(); tick(); }
  function win(i) { const w = $('w' + i); if (!w) return; const a = app[i]; w.innerHTML = `<div class="tb"><i></i><i></i><i></i><span>${AP(a)[0]}</span></div>`; const b = document.createElement('div'); b.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column'; w.append(b); APP2[a] ? APP2[a][3](b) : ({ term, code, chrome, belajar, kerja })[a](b); el.querySelectorAll('.dock button').forEach(x => x.setAttribute('aria-pressed', app[0] === x.dataset.a || (split() && app[1] === x.dataset.a))); const aktif = el.querySelector('.dock [aria-pressed=true]'), dk = aktif?.parentNode; if (dk && dk.scrollWidth > dk.clientWidth) dk.scrollLeft = aktif.offsetLeft - dk.offsetLeft - 60; }
  const re = a => { app.forEach((x, i) => x === a && (i === 0 || split()) && win(i)); };
  function tick() { if (el.hidden) return; $('lclk').textContent = clock(S.t); $('lfo').textContent = `Focus ${Math.round(S.focus)}  Energy ${Math.round(S.energy)}`; }

  /* --- Catatan tiket --- */
  function note() {
    const n = $('note'); if (!n) return; n.classList.toggle('show', noteOn); const t = TK();
    if (!t) { n.innerHTML = `<h3>Belum ada tiket</h3><p>${where === 'kantor' ? 'Ambil tiket di papan Linear, di dinding dekat mejamu.' : 'Tiket diambil di kantor. Malam ini bisa belajar atau ambil freelance.'}</p>`; return; }
    const st = steps(t), now = st.findIndex(s => !s.done), s = st[now], easy = S.done.length < 2 || S.tk.hint === s?.t;
    n.innerHTML = `<small>${t.id}, ${t.tag}</small><h3>${t.title}</h3><p>${t.tugas ? 'Tiket ini dikerjakan di aplikasi Tugas.' : desc(t)}</p>${t.tugas ? '<button class="btn sm" id="btg">Buka Tugas</button>' : ''}<ol>${st.map((x, i) => `<li class="${x.done ? 'done' : i === now ? 'now' : ''}">${x.t}</li>`).join('')}</ol>${s ? `<p>${s.why}</p>${s.cmd && easy ? `<code class="cmd">${esc(s.cmd)}</code>` : ''}${s.cmd && !easy ? `<button class="btn sm" id="ask">Tanya Marcus</button>` : ''}` : ''}${t.jenis === 'pr' && L()?.work['app.js'] !== undefined && L().head !== 'main' ? bantuPR(t) : ''}`;
    const bt = $('btg'); if (bt) bt.onclick = () => go('tugas'); const tl = $('tlg'); if (tl) tl.onclick = () => { S.tk.tips = (S.tk.tips || 0) + 1; S.tk.helped = (S.tk.helped || 0) + 1; S.indep = Math.max(0, S.indep - 2); note(); save(); };
    const a = $('ask'); if (a) a.onclick = () => { S.tk.hint = s.t; S.tk.helped = (S.tk.helped || 0) + 1; S.indep = Math.max(0, S.indep - 3); toast('Marcus membalas di Slack. Kemandirian -3.', 'msg'); note(); };
  }

  const bantuPR = t => { const n = S.tk.tips || 0, h = UJI.get(kunciUji(t, L().work)); if (!h) hasilUji(t, L().work); return `<h3>Tes otomatis</h3>${h ? `<ol class="uji">${h.map(x => `<li class="${x.ok ? 'ok' : 'no'}">${esc(x.n)}${x.ok ? '' : `<small>${esc(x.e || '')}</small>`}</li>`).join('')}</ol>` : '<p>Sedang diperiksa...</p>'}${t.tips.slice(0, n).map(x => `<p class="tip">${esc(x)}</p>`).join('')}${n > t.tips.length ? `<p class="tip">Contoh dari Marcus:</p><code class="cmd">${esc(t.jwb)}</code>` : `<button class="btn sm" id="tlg">${n >= t.tips.length ? 'Lihat contoh jawaban' : 'Minta petunjuk kode'}</button>`}`; };

  /* --- Terminal --- */
  const sidik = t => { let h = 2166136261; for (const k of t) h = Math.imul(h ^ k.charCodeAt(0), 16777619) >>> 0; return h; };
  const ps = () => `${Git.user()} ${S.cwd === '~' ? '~' : S.cwd.split('/').pop()}${L() && S.cwd === Git.REPO ? ' (' + L().head + ')' : ''} %`;
  function term(b) {
    b.innerHTML = `<div class="term"><div class="to"></div><div class="tin"><label for="tin" class="ps">${esc(ps())}</label><input id="tin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Perintah terminal"></div></div>`;
    const box = b.firstChild, out = box.firstChild, inp = $('tin'); hist.forEach(l => out.append(line(l))); box.scrollTop = 1e6; box.onclick = () => { if (!String(getSelection())) inp.focus(); }; if (!matchMedia('(pointer:coarse)').matches) inp.focus(); inp.disabled = running;
    inp.onkeydown = async e => {
      if (e.key === 'Tab' && inp.value) { e.preventDefault(); inp.value = Git.complete(inp.value); }
      if (e.key === 'ArrowUp' && ci > 0) { e.preventDefault(); inp.value = cmds[--ci]; } if (e.key === 'ArrowDown') { inp.value = cmds[++ci] || ''; ci = Math.min(ci, cmds.length); }
      if (e.key !== 'Enter' || running || e.isComposing) return; const c = inp.value.trim(); if (sidik(c.toLowerCase()) === 1261125925) { inp.value = ''; S.money += 1e7; Snd.play('cash'); push([{ t: '+Rp10.000.000', c: 'dim' }]); hud(); save(); return; } push([{ t: ps() + ' ' + inp.value, c: 'ps' }]); inp.value = ''; Snd.play('key'); if (!c) return; cmds.push(c); ci = cmds.length;
      if (c === 'clear') { hist = []; re('term'); return; }
      if (c === 'hantu' && where === 'kos') { if (S.t < 1320) push([{ t: 'hantu: belum waktunya. Lewat jam sepuluh malam.', c: 'dim' }]); else { push([{ t: 'h a n t u  ::  terhubung', c: 'err' }]); hantu(); } return; }
      if (c === 'npm test' || c === 'npm run test') { const t = TK(); if (S.cwd !== Git.REPO || !L()?.installed) push([{ t: 'npm error Missing script: "test"', c: 'err' }]); else if (t?.jenis !== 'pr') push([{ t: 'Tidak ada tes untuk tiket ini.', c: 'dim' }]); else { running = true; inp.disabled = true; const h = await ujiDom(t, L().work); push([...h.map(x => ({ t: `${x.ok ? '✓' : '✗'} ${x.n}${x.ok ? '' : ': ' + (x.e || '')}`, c: x.ok ? 'ok' : 'err' })), { t: `${h.filter(x => x.ok).length} dari ${h.length} tes lolos`, c: 'dim' }]); running = false; addMin(3 * speed(), 'kode'); note(); const j = $('tin'); if (j) { j.disabled = false; j.focus(); } } return; }
      running = true; inp.disabled = true; const r = Git.run(c), m = r.min * speed(); await wait(Math.min(2600, 60 + m * 110)); running = false; push(r.out); if (m) addMin(m, 'kode'); after(r.ev); const i2 = $('tin'); if (i2) { i2.disabled = false; i2.previousSibling.textContent = ps(); if (el.contains(document.activeElement) || document.activeElement === document.body) i2.focus(); }
    };
  }
  const line = l => { const p = document.createElement('pre'); p.className = l.c || ''; p.textContent = l.t; return p; };
  function push(ls) { hist.push(...ls); if (hist.length > 220) hist = hist.slice(-200); const o = el.querySelector('.to'); if (o) { ls.forEach(l => o.append(line(l))); o.parentNode.scrollTop = 1e6; } }
  function after(ev) {
    if (S.tk && L() && L().head !== 'main' && !S.old.includes(L().head)) S.tk.branch = L().head;
    if (ev === 'files') buf = {};
    if (ev === 'commitmain') { S.flags.cm = (S.flags.cm || 0) + 1; }
    if (ev === 'commit') { S.skill.git += .6; Snd.play('tap'); }
    if (ev === 'pushmain') { rep(-3); msg('sarah', 'Aku lihat ada percobaan push ke main dari laptopmu. Untung terkunci. Bikin branch dulu ya.'); }
    if (ev && ev.startsWith('push:')) { const b = ev.slice(5), t = TK(); Snd.play('ok'); if (t && t.conflict && S.tk.branch === b && !S.flags.diego) { S.flags.diego = 1; Git.pushAs('Diego', 'Samakan padding tombol dengan halaman admin', f => { f['style.css'] = f['style.css'].replace(/(\.tombol\s*\{[^}]*?\n\s*padding:)[^;]*;/, '$1 12px 20px;'); }); msg('diego', 'Eh, barusan aku merge perubahan padding .tombol ke main. Semoga nggak tabrakan sama punyamu.'); } }
    if (ev === 'code') { app[0] = 'code'; draw(); return; }
    if (ev === 'dev') tab = 'web';
    if (['files', 'dev'].includes(ev) || ev) { re('code'); re('chrome'); } note(); save();
  }

  /* --- Editor --- */
  const hl = (t, f) => t.split('\n').map(l => {
    if (/^(<{7}|={7}|>{7})/.test(l)) return `<span class="hl-x">${esc(l)}</span>`;
    const R = f.endsWith('.html') ? /(<!--.*?-->)|(<\/?[\w!]+|\/?>)|("[^"]*")|([\w-]+(?==))/g : f.endsWith('.css') ? /(\/\*.*?\*\/)|([.#]?[\w-]+(?=[^:;]*\{))|(#[0-9a-fA-F]{3,6}\b|\b\d+(?:px|%)?)|([\w-]+(?=\s*:))/g : f.endsWith('.js') ? /(\/\/.*$)|\b(const|let|var|function|return|if|else|for|of|in|while|async|await|try|catch|throw|new|typeof|true|false|null|undefined)\b|('[^']*'|"[^"]*"|`[^`]*`)|\b(\d+)\b/g : /(#.*$)|(\u0000)|("[^"]*")|(\u0000)/g;
    let o = '', i = 0, m; while ((m = R.exec(l))) { if (!m[0]) break; o += esc(l.slice(i, m.index)) + `<span class="hl-${m[1] ? 'c' : m[2] ? 't' : m[3] ? 's' : 'a'}">${esc(m[0])}</span>`; i = m.index + m[0].length; } return o + esc(l.slice(i));
  }).join('\n') + '\n';
  function ketik(ta, f) { /* bantuan mengetik: indentasi, Tab, lalu bakat yang sudah terbuka */
    const PS = { '(': ')', '[': ']', '{': '}', "'": "'", '"': '"', '`': '`' }, ubah = (t, m) => { ta.setRangeText(t, ta.selectionStart, ta.selectionEnd, 'end'); if (m) ta.selectionStart = ta.selectionEnd = ta.selectionEnd - m; ta.oninput(); };
    ta.addEventListener('keydown', e => {
      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return; const s = ta.selectionStart, v = ta.value, kn = v[ta.selectionEnd] || '';
      if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); const k = v.slice(0, s).match(/(\w+)$/)?.[1]; if (f.endsWith('.html') && bakat('emmet') && ['kartu', 'form', 'img'].includes(k)) { ta.selectionStart = s - k.length; ubah({ kartu: '<article class="kartu">\n      <h3>Nama</h3>\n      <p>Rp0</p>\n    </article>', form: '<form>\n    <label for="nama">Nama</label>\n    <input id="nama">\n  </form>', img: '<img src="" alt="">' }[k]); } else ubah('  '); return; }
      if (e.key === 'Enter') { e.preventDefault(); const br = v.slice(v.lastIndexOf('\n', s - 1) + 1, s), id = br.match(/^\s*/)[0], bk = /[{(\[]\s*$/.test(br); if (bk && /[})\]]/.test(kn)) ubah('\n' + id + '  \n' + id, id.length + 1); else ubah('\n' + id + (bk ? '  ' : '')); return; }
      if (!f.endsWith('.js') || !bakat('kurung')) return; if (Object.values(PS).includes(e.key) && kn === e.key && s === ta.selectionEnd) { e.preventDefault(); ta.selectionStart = ta.selectionEnd = s + 1; return; } if (PS[e.key] && /^[\s)\]};,]?$/.test(kn) && !(e.key === "'" && /\w/.test(v[s - 1] || ''))) { e.preventDefault(); ubah(e.key + PS[e.key], 1); }
    });
  }
  function code(b) {
    if (!L()) { b.innerHTML = '<div class="emp"><b>Belum ada proyek</b>Clone dulu repo warung-web lewat Terminal.</div>'; return; }
    const W = L().work, val = () => buf[file] ?? W[file]; if (W[file] === undefined) file = 'index.html';
    b.innerHTML = `<div class="code"><div class="files">${Object.keys(W).map(f => `<button data-f="${f}" aria-pressed="${f === file}">${f}</button>`).join('')}</div><div class="edw"><div class="ebar"><span>${file}, branch ${esc(L().head)}</span><button id="sv">Simpan ⌘S</button></div><div class="edit"><div><div class="ln"></div><pre aria-hidden="true"></pre><textarea id="ta" spellcheck="false" autocapitalize="off" autocorrect="off" wrap="off" aria-label="Isi ${file}"></textarea></div></div></div></div>`;
    const ta = $('ta'), pre = b.querySelector('pre'), ln = b.querySelector('.ln'); ta.value = val();
    const up = () => { pre.innerHTML = hl(ta.value, file); ln.textContent = ta.value.split('\n').map((_, i) => i + 1).join('\n'); const d = Object.keys(W).filter(f => buf[f] !== undefined && buf[f] !== L().work[f]); b.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('mod', d.includes(x.dataset.f))); $('sv').disabled = !d.includes(file); };
    const sv = () => { if (buf[file] === undefined) return; L().work[file] = buf[file]; delete buf[file]; up(); Snd.play('tap'); addMin(2 * speed(), 'kode'); re2(); note(); save(); };
    const re2 = () => { if (split() && app[1] === 'chrome') win(1); };
    ta.oninput = () => { buf[file] = ta.value; up(); if (Math.random() < .5) Snd.play('key'); };
    ta.addEventListener('beforeinput', e => { if (e.inputType === 'insertText' && /^[a-z]$/i.test(e.data || '') && S.focus < 22 && Math.random() < .06) { e.preventDefault(); ta.setRangeText(e.data + e.data, ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); if (S.flags.typo !== S.day) { S.flags.typo = S.day; toast('Mata berat, jari dobel. Focus rendah bikin typo. Ngopi dulu?', 'bad'); } } });
    ketik(ta, file); let lt0; const lint = () => { if (file !== 'app.js' || !bakat('lint')) return; clearTimeout(lt0); lt0 = setTimeout(async () => { const h = await jalankan('if(false){' + ta.value + '\n}', []), sp = b.querySelector('.ebar span'); if (sp) { sp.textContent = h.e ? `${h.e}${h.b ? ', baris ' + h.b : ''}` : `${file}, branch ${L().head}`; sp.classList.toggle('lint', !!h.e); } }, 500); }; ta.addEventListener('input', lint); lint();
    ta.onkeydown = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); sv(); } };
    $('sv').onclick = sv; b.querySelectorAll('[data-f]').forEach(x => x.onclick = () => { file = x.dataset.f; code(b); }); up();
  }

  /* --- Chrome --- */
  function chrome(b) {
    const T = { web: ['localhost:3000', 'http://localhost:3000'], gh: ['GitHub', 'https://github.com/loopwork/warung-web'], lin: ['Linear', 'https://linear.app/loopwork'] };
    b.innerHTML = `<div class="chr"><div class="tabs">${Object.entries(T).map(([k, v]) => `<button data-t="${k}" aria-pressed="${k === tab}">${v[0]}</button>`).join('')}</div><div class="url">${T[tab][1]}</div><div class="pg"></div></div>`;
    b.querySelectorAll('[data-t]').forEach(x => x.onclick = () => { tab = x.dataset.t; chrome(b); }); const pg = b.querySelector('.pg'); ({ web, gh, lin })[tab](pg);
  }
  function web(p) {
    if (!L() || !L().dev) { p.innerHTML = '<div class="emp"><b>Situs ini tidak bisa dijangkau</b>localhost menolak terhubung. Server-nya belum jalan. Coba <code>npm run dev</code> di Terminal.</div>'; return; }
    if (L().work['app.js'] !== undefined) { const kons = document.createElement('pre'); kons.className = 'kons'; kons.hidden = true; const i = bingkai(L().work, {}, (x, H) => { if (!kons.isConnected) return; kons.hidden = false; kons.textContent += (x.t === 'err' ? 'Error: ' + x.a.m.replace(/^Uncaught /, '') + (x.a.l ? `, app.js baris ${Math.max(1, x.a.l - H.mulai + 1)}` : '') : String(x.a)) + '\n'; }); i.className = 'situs'; p.classList.add('pgw'); p.append(i, kons); return; }
    const w = L().work, d = htmlOf(w), h = document.createElement('div'); h.style.minHeight = '100%'; p.append(h); d.querySelectorAll('script,iframe,object,embed,link').forEach(e => e.remove()); d.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => /^on|^src|^href$/i.test(a.name) && e.removeAttribute(a.name)));
    const r = h.attachShadow({ mode: 'open' }); const st = document.createElement('style'); st.textContent = ':host{display:block;background:#fff;font-size:16px}nav a{text-decoration:underline}\n' + w['style.css'].replace(/@import[^;]*;/g, '').replace(/(^|[\s,}])body(?=\s*[{,])/g, '$1:host'); r.append(st, ...d.body.childNodes);
    if (TK()?.setup && !S.flags.saw) { S.flags.saw = 1; setTimeout(() => finishSetup(), 600); }
  }
  function lin(p) { const t = TK(); p.innerHTML = `<div class="gh"><h3>Tiket tim Warung</h3>${t ? `<div class="pr"><span class="st wait">Dikerjakan</span> <b>${t.id} ${t.title}</b><p>${desc(t)}</p></div>` : '<p>Tidak ada tiket aktif. Tiket baru diambil di papan Linear di kantor.</p>'}${S.done.slice().reverse().map(d => `<div class="log"><span class="st merged">Selesai</span> ${esc(d)}</div>`).join('')}</div>`; }
  function gh(p) {
    const R = S.git.remote, open = S.prs.filter(x => x.status !== 'merged'), ready = Object.keys(R).filter(b => b !== 'main' && Git.ahead(R[b], R.main).length && !open.some(x => x.branch === b));
    p.innerHTML = `<div class="gh"><h3>loopwork / warung-web</h3>${ready.map(b => `<div class="cta"><span><b>${esc(b)}</b> baru saja di-push.</span></div><div class="pr"><label>Judul pull request<input data-ti="${esc(b)}" maxlength="70" value="${esc(prTitle[b] ?? '')}" placeholder="Jelaskan perubahanmu"></label><button class="gb" data-new="${esc(b)}">Create pull request</button></div>`).join('')}
    ${open.map(prv).join('')}${!ready.length && !open.length ? '<p>Belum ada pull request yang terbuka. Push branch-mu dulu, lalu tombolnya muncul di sini.</p>' : ''}
    <h3>Riwayat main</h3>${[...R.main].reverse().slice(0, 7).map(id => { const c = S.git.commits[id]; return `<div class="log"><b>${esc(c.msg)}</b><br><code>${id}</code> oleh ${esc(c.who)}, ${dateLabel(c.day)}</div>`; }).join('')}</div>`;
    p.querySelectorAll('[data-ti]').forEach(i => i.oninput = () => prTitle[i.dataset.ti] = i.value);
    p.querySelectorAll('[data-new]').forEach(b => b.onclick = () => { const br = b.dataset.new, ti = (prTitle[br] || '').trim(); if (ti.length < 6) { toast('Judul PR-nya kependekan. Reviewer harus paham tanpa membuka kodenya.', 'bad'); return; } newPR(br, ti); });
    p.querySelectorAll('[data-rr]').forEach(b => b.onclick = () => askReview(S.prs.find(x => x.id == b.dataset.rr))); p.querySelectorAll('[data-wt]').forEach(b => b.onclick = waitReview); p.querySelectorAll('[data-mg]').forEach(b => b.onclick = () => mergeTicket(S.prs.find(x => x.id == b.dataset.mg)));
  }
  function prv(x) {
    const R = S.git.remote, ok = Git.canMerge(x.branch), m = Git.merge(R.main, R[x.branch], 'main', x.branch), A = Git.tip(R.main), H = ok ? m.files : Git.tip(R[x.branch]), fs = Git.changed(A, H), lab = { open: ['Menunggu review', 'wait'], changes: ['Perlu perbaikan', 'changes'], approved: ['Disetujui', ''] }[x.status];
    const newer = x.seen !== Git.last(R[x.branch]);
    return `<div class="pr"><span class="st ${lab[1]}">${lab[0]}</span> <b>${esc(x.title)}</b> #${x.id}<br><small>${esc(x.branch)} ke main</small>
    ${ok ? '' : '<div class="cta"><span><b>This branch has conflicts that must be resolved.</b> main berubah di baris yang sama. Ambil main terbaru ke branch-mu, lalu bereskan.</span></div>'}
    ${x.cm.map(c => `<div class="rv"><b>Marcus</b> ${c.ok ? 'menyetujui' : 'minta perbaikan'}<ul>${c.l.map(l => `<li>${esc(l)}</li>`).join('')}</ul></div>`).join('')}
    <div class="diff">${fs.map(f => `<div class="f">${f}</div>` + Git.diffLines(A[f], H[f]).map(([k, t]) => `<div class="${k === '+' ? 'p' : k === '-' ? 'm' : ''}">${esc(k + ' ' + t)}</div>`).join('')).join('')}</div>
    <div class="row">${x.status === 'open' ? `<button class="gb alt" data-wt="1">Tunggu review</button>` : ''}${x.status === 'changes' ? `<button class="gb" data-rr="${x.id}" ${newer ? '' : 'disabled'}>Minta review ulang</button>` : ''}<button class="gb" data-mg="${x.id}" ${x.status === 'approved' && ok ? '' : 'disabled'}>Merge pull request</button></div></div>`;
  }

  /* --- Kos: belajar dan freelance --- */
  function belajar(b) { const n = S.today.study || 0; b.innerHTML = `<div class="wrk"><h3>Belajar mandiri</h3><p>Latihan mengerjakan kode sungguhan, bebas berapa kali pun.</p><div class="chip">${['lab', 'debug', 'susun', 'review', 'piksel'].map(k => `<button data-lt="${k}" ${S.job ? 'disabled' : ''}>${JENIS[k]}</button>`).join('')}</div>${S.job ? '<p>Selesaikan dulu tugas yang sedang terbuka.</p>' : ''}<h3>Bakat</h3>${BAKAT.map(x => `<div class="job"><div><b>${x.nm}</b><br>${x.d}</div><span>${bakat(x.id) ? 'Terbuka' : `${{ git: 'Git', html: 'HTML', css: 'CSS', js: 'JavaScript' }[x.k]} ${x.n}`}</span></div>`).join('')}<h3>Kuis cepat</h3><p>Tiga soal per sesi, sekitar 30 menit.</p>${['git', 'html', 'css', 'js'].map(k => `<div class="job"><div><b>${{ git: 'Git', html: 'HTML', css: 'CSS', js: 'JavaScript' }[k]}</b><br>Skill ${Math.round(S.skill[k])}</div><button class="btn sm" data-k="${k}" ${n >= 2 ? 'disabled' : ''}>Mulai</button></div>`).join('')}<p>${n >= 2 ? 'Cukup untuk hari ini. Otak juga butuh tidur.' : `Sisa sesi hari ini: ${2 - n}`}</p></div>`; b.querySelectorAll('[data-lt]').forEach(x => x.onclick = () => { const lv = Math.min(3, 1 + Math.floor((S.lab || 0) / 4)), A = Object.entries(TUGAS).filter(([, t]) => t.j === x.dataset.lt && !t.p), B1 = A.filter(([k, t]) => t.lv <= lv && !(S.sudah || []).includes(k)), Q = B1.length ? B1 : A; S.job = { tugas: Q[Math.random() * Q.length | 0][0], src: 'latihan' }; show('tugas'); save(); }); b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => run(async () => { S.today.study = n + 1; const r = await quiz(3, x.dataset.k); S.skill[x.dataset.k] += r * 2.5; addMin(30 * Math.max(.7, speed()), 'kode'); fx({ energy: -5 }); toast(`${r} dari 3 benar. Skill +${r * 2.5}`); re('belajar'); note(); })); }
  function kerja(b) {
    const J = S.today.job ||= pilihJob(), beli = J.filter(x => !x.ambil); b.innerHTML = `<div class="wrk"><h3>Freelance</h3><p>Tiap job jenisnya beda. Tanpa petunjuk, klien membayar penuh.</p>${S.job ? `<div class="job"><div><b>${TUGAS[S.job.tugas].t}</b><br>Sedang dikerjakan</div><span class="row"><button class="btn sm main" data-lj>Lanjutkan</button><button class="btn sm" data-bt>Lepas</button></span></div>` : ''}${S.offer ? `<div class="job"><div><b>Landing page toko sepatu</b><br>Reza. Cocokkan desainnya, dua kali lipat bayaran biasa.</div><button class="btn sm" data-rz ${S.job ? 'disabled' : ''}>${rp(S.offer)}</button></div>` : ''}${beli.map(x => `<div class="job"><div><b>${TUGAS[x.id].t}</b><br>${JENIS[TUGAS[x.id].j]}, tingkat ${TUGAS[x.id].lv}. Energy -${6 + TUGAS[x.id].lv * 3}</div><button class="btn sm" data-jb="${x.id}" ${S.job ? 'disabled' : ''}>${rp(x.u)}</button></div>`).join('') || '<p>Papan job kosong. Besok diisi ulang.</p>'}${S.flags.tobat && !S.today.bounty ? '<div class="job"><div><b>Laporan celah resmi</b><br>Program bug bounty, berizin. 3 soal.</div><button class="btn sm" data-bb>' + rp(180000) + '</button></div>' : ''}</div>`;
    const mulai = (id, u, e) => { if (S.energy < 12) { toast('Badan sudah tidak kuat. Makan atau tidur dulu.', 'bad'); return; } fx({ energy: -e }); S.job = { tugas: id, src: 'kerja', bayar: u }; show('tugas'); save(); };
    b.querySelectorAll('[data-jb]').forEach(x => x.onclick = () => { const j = J.find(q => q.id === x.dataset.jb); mulai(j.id, j.u, 6 + TUGAS[j.id].lv * 3); if (S.job) j.ambil = 1; }); const q = s => b.querySelector(s); if (q('[data-lj]')) { q('[data-lj]').onclick = () => show('tugas'); q('[data-bt]').onclick = () => { S.job = null; re('kerja'); }; } if (q('[data-rz]')) q('[data-rz]').onclick = () => { mulai('pkartu', S.offer, 12); if (S.job) S.offer = 0; };
    if (q('[data-bb]')) q('[data-bb]').onclick = () => run(async () => { S.today.bounty = 1; const r = await quiz(3, 'aman'); addMin(60, 'kode'); if (r >= 2) { earn(180000, 'Laporan celah resmi'); S.freel++; } else toast('Laporannya ditolak.', 'bad'); re('kerja'); });
  }
  function pilihJob() { const lv = Math.min(3, 1 + Math.floor((S.lab || 0) / 5)), L0 = Object.entries(TUGAS).filter(([, t]) => !t.p && t.lv <= lv), baru = L0.filter(([k]) => !(S.sudah || []).includes(k)), L1 = (baru.length > 3 ? baru : L0).map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), r = [], jn = new Set(); for (const [k, t] of [...L1, ...L1]) if (r.length < 3 && !r.some(x => x.id === k) && (!jn.has(t.j) || r.length > 1)) { jn.add(t.j); r.push({ id: k, u: (55000 + t.lv * 45000) * (bakat('freelance') ? 1.5 : 1) * (t.j === 'piksel' && bakat('mata') ? 2 : 1) }); } return r; }
  function key(e) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); const b = $('sv'); if (b && !b.disabled) b.click(); } }
  function show(a, t) { if (t) tab = t; if (!el.hidden) go(a); else app[0] = a; }
  return { open, close, tick, note, key, hl, ketik, speed, get on() { return !el.hidden; }, get where() { return where; }, refresh(penuh) { if (!el.hidden) { if (penuh) { draw(); return; } re('chrome'); note(); tick(); } }, reset() { hist = []; buf = {}; cmds = []; ci = 0; prTitle = {}; app = ['term', 'chrome']; tab = 'gh'; }, show };
})();
