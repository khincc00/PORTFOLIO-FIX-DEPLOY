/* Simulasi Git kecil: commit, branch, remote, merge tiga arah, dan konflik sungguhan. */
const Git = (() => {
  const cp = o => JSON.parse(JSON.stringify(o)), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const hash = () => Array.from({ length: 7 }, () => '0123456789abcdef'[Math.random() * 16 | 0]).join('');
  const last = l => l[l.length - 1];
  const G = () => S.git, L = () => S.git.L;
  const tip = list => G().commits[last(list)].files;
  const mk = (files, msg, who) => { const id = hash(); G().commits[id] = { id, msg, who, files: cp(files), day: S.day }; return id; };
  function init(files) { S.git = { commits: {}, remote: {}, L: null }; S.git.remote.main = [mk(files, 'Rilis awal situs Warung Bu Tini', 'Marcus')]; }

  function lcs(a, b) {
    const n = a.length, m = b.length, d = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
    const map = Array(n).fill(-1); let i = 0, j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) map[i++] = j++; else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
    return map;
  }
  function diff3(o, a, b, la, lb) {
    o = o.split('\n'); a = a.split('\n'); b = b.split('\n');
    const ma = lcs(o, a), mb = lcs(o, b), out = []; let i = 0, x = 0, y = 0, bad = false;
    const put = (O, A, B) => {
      if (eq(A, O)) out.push(...B); else if (eq(B, O) || eq(A, B)) out.push(...A);
      else { bad = true; out.push('<<<<<<< ' + la, ...A, '=======', ...B, '>>>>>>> ' + lb); }
    };
    for (let k = 0; k < o.length; k++) if (ma[k] >= x && mb[k] >= y) { put(o.slice(i, k), a.slice(x, ma[k]), b.slice(y, mb[k])); out.push(o[k]); i = k + 1; x = ma[k] + 1; y = mb[k] + 1; }
    put(o.slice(i), a.slice(x), b.slice(y));
    return { text: out.join('\n'), bad };
  }
  function merge(ours, theirs, lo, lt) {
    const base = [...ours].reverse().find(c => theirs.includes(c)), O = base ? G().commits[base].files : {}, A = tip(ours), B = tip(theirs), files = {}, bad = [];
    for (const f of new Set([...Object.keys(A), ...Object.keys(B)])) { const r = diff3(O[f] || '', A[f] || '', B[f] || '', lo, lt); files[f] = r.text; if (r.bad) bad.push(f); }
    return { files, bad };
  }
  const ahead = (br, base) => br.filter(c => !base.includes(c));
  const changed = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(f => a[f] !== b[f]);
  const canMerge = br => merge(G().remote[br], G().remote.main, br, 'main').bad.length === 0;
  function mergePR(br, title) {
    const r = G().remote, m = merge(r.main, r[br], 'main', br);
    r.main = [...r.main, ...ahead(r[br], r.main), mk(m.files, 'Merge PR: ' + title, S.name)];
  }
  function pushAs(who, msg, edit) { const r = G().remote, f = cp(tip(r.main)); edit(f); r.main = [...r.main, mk(f, msg, who)]; }
  function diffLines(a, b) {
    a = (a || '').split('\n'); b = (b || '').split('\n'); const m = lcs(a, b), out = []; let j = 0;
    a.forEach((l, i) => { if (m[i] < 0) out.push(['-', l]); else { while (j < m[i]) out.push(['+', b[j++]]); out.push([' ', l]); j++; } });
    while (j < b.length) out.push(['+', b[j++]]);
    return out.filter((r, i) => r[0] !== ' ' || out.slice(Math.max(0, i - 2), i + 3).some(q => q[0] !== ' '));
  }

  /* ---- shell ---- */
  const HOME = { '~': ['Desktop', 'Documents', 'projects'], '~/projects': [], '~/Desktop': [], '~/Documents': [] }, REPO = '~/projects/warung-web';
  const o = (t, c) => ({ t, c });
  const tips = t => o('↳ ' + t, 'tip');
  function files() { return L() ? L().work : {}; }
  function ls(dir) { if (dir === REPO) return L() ? [...Object.keys(L().work), ...(L().installed ? ['node_modules'] : [])] : null; if (dir === '~/projects') return L() ? ['warung-web'] : []; return HOME[dir] || null; }
  function resolve(cwd, p) {
    if (!p || p === '~') return '~'; let parts = p.startsWith('~') ? [] : cwd.split('/');
    for (const s of p.split('/')) { if (!s || s === '.') continue; if (s === '..') parts.length > 1 && parts.pop(); else parts.push(s); }
    return parts.join('/').replace(/^$/, '~');
  }
  const split = s => (s.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(w => w.replace(/^(["'])(.*)\1$/, '$2'));

  function run(line) {
    const a = split(line.trim()), c = a[0]; if (!c) return { out: [] };
    const cwd = S.cwd, R = (out, min = 1, ev) => ({ out: [].concat(out), min, ev });
    switch (c) {
      case 'help': return R([o('Perintah yang jalan di sini:'), o('  pwd  ls  cd  cat  clear  code .'), o('  git clone | status | diff | log | branch | checkout -b | switch'), o('  git add | commit -m "..." | push | pull | merge | restore'), o('  git show <kode> | revert <kode>'), o('  npm install  npm run dev  npm test')], 0);
      case 'pwd': return R(o('/Users/' + user() + cwd.slice(1)));
      case 'whoami': return R(o(user()));
      case 'echo': return R(o(a.slice(1).join(' ')));
      case 'date': return R(o(dateLabel(S.day) + ' ' + clock(S.t)));
      case 'ls': { const d = resolve(cwd, a.filter(x => !x.startsWith('-'))[1] || '.'), l = ls(d); return R(l ? (l.length ? o(l.join('   '), 'dir') : tips('Folder ini masih kosong.')) : o('ls: ' + a[1] + ': No such file or directory', 'err')); }
      case 'cd': { const d = resolve(cwd, a[1]); if (!ls(d)) return R([o('cd: no such file or directory: ' + a[1], 'err'), tips('Ketik ls untuk melihat isi folder ini.')]); S.cwd = d; return R([]); }
      case 'cat': { if (cwd !== REPO || !files()[a[1]]) return R(o(`cat: ${a[1] || ''}: No such file or directory`, 'err')); return R(o(files()[a[1]].trimEnd())); }
      case 'code': return cwd === REPO ? R(o('Membuka VS Code...', 'dim'), 1, 'code') : R(tips('Masuk dulu ke folder proyeknya: cd warung-web'));
      case 'npm': return npm(a, R);
      case 'git': return git(a, R);
      case 'sudo': return R(o(user() + ' is not in the sudoers file. Bu Ratna sudah diberi tahu.', 'err'));
      case 'rm': return R(tips('Marcus menyita perintah rm dari anak magang sejak insiden 2023.'));
      default: return R([o('zsh: command not found: ' + c, 'err'), tips('Cek ejaannya, atau ketik help.')], 1);
    }
  }
  const user = () => (S.name || 'magang').toLowerCase().replace(/[^a-z0-9]/g, '') || 'magang';
  function npm(a, R) {
    if (S.cwd !== REPO) return R([o('npm error enoent Could not read package.json', 'err'), tips('npm harus dijalankan di dalam folder proyek. Kamu sekarang di ' + S.cwd)], 2);
    if (a[1] === 'install' || a[1] === 'i') { L().installed = true; return R([o('added 214 packages in 9s'), o('found 0 vulnerabilities', 'ok')], 10); }
    if (a[1] === 'run' && a[2] === 'dev' || a[1] === 'start') {
      if (!L().installed) return R([o('sh: vite: command not found', 'err'), tips('Paketnya belum dipasang. Jalankan npm install dulu.')], 2);
      L().dev = true; return R([o('  VITE  ready in 412 ms', 'ok'), o('  ➜  Local:  http://localhost:3000/', 'dir'), tips('Server jalan di tab terminal kedua. Buka Chrome untuk melihatnya.')], 6, 'dev');
    }
    return R(o('Unknown command: ' + (a[1] || ''), 'err'));
  }
  function setBranch(b, list) { const l = L(); l.branches[b] = list; l.head = b; l.index = cp(tip(list)); l.work = cp(tip(list)); }
  function dirty() { const l = L(), h = tip(l.branches[l.head]); return changed(h, l.work).length || changed(h, l.index).length; }

  function git(a, R) {
    const s = a[1], g = G();
    if (s === 'clone') {
      if (!/warung-web/.test(a[2] || '')) return R([o('fatal: repository not found', 'err'), tips('Alamatnya: https://github.com/loopwork/warung-web.git')]);
      if (L()) return R(o("fatal: destination path 'warung-web' already exists.", 'err'));
      if (S.cwd !== '~/projects') return R(tips('Clone-nya di folder projects ya, biar rapi. Jalankan cd ~/projects dulu.'), 0);
      const m = g.remote.main; g.L = { branches: { main: [...m] }, head: 'main', index: cp(tip(m)), work: cp(tip(m)), merging: null, installed: false, dev: false };
      return R([o("Cloning into 'warung-web'..."), o('Receiving objects: 100% (18/18), done.', 'ok')], 5);
    }
    if (!s || s === '--help') return R(o('usage: git <command>'), 0);
    if (s === '--version') return R(o('git version 2.47.1'), 0);
    if (S.cwd !== REPO) return R([o('fatal: not a git repository (or any of the parent directories): .git', 'err'), tips(L() ? 'Masuk ke foldernya: cd ~/projects/warung-web' : 'Belum ada repo di sini. Mulai dari git clone.')]);
    const l = L(), cur = l.branches[l.head], head = tip(cur);
    switch (s) {
      case 'status': {
        const st = changed(head, l.index), un = changed(l.index, l.work), r = [o('On branch ' + l.head)], rem = g.remote[l.head];
        if (rem) { const n = ahead(cur, rem).length, b = ahead(rem, cur).length; if (n) r.push(o(`Your branch is ahead of 'origin/${l.head}' by ${n} commit${n > 1 ? 's' : ''}.`)); if (b) r.push(o(`Your branch is behind 'origin/${l.head}' by ${b} commit${b > 1 ? 's' : ''}.`)); }
        if (l.merging) r.push(o('You have unmerged paths or an unfinished merge.', 'err'));
        if (st.length) r.push(o('Changes to be committed:'), ...st.map(f => o('        modified:   ' + f, 'ok')));
        if (un.length) r.push(o('Changes not staged for commit:'), ...un.map(f => o('        modified:   ' + f, 'err')));
        if (!st.length && !un.length && !l.merging) r.push(o('nothing to commit, working tree clean'));
        return R(r);
      }
      case 'branch': {
        if (a[2] === '-d' || a[2] === '-D') { if (!l.branches[a[3]] || a[3] === l.head || a[3] === 'main') return R(o('error: cannot delete branch ' + (a[3] || ''), 'err')); delete l.branches[a[3]]; return R(o('Deleted branch ' + a[3])); }
        if (a[2] && !a[2].startsWith('-')) { if (l.branches[a[2]]) return R(o(`fatal: a branch named '${a[2]}' already exists`, 'err')); l.branches[a[2]] = [...cur]; return R(tips('Branch dibuat, tapi kamu masih di ' + l.head + '. Pindah dengan git checkout ' + a[2])); }
        return R(Object.keys(l.branches).map(b => o((b === l.head ? '* ' : '  ') + b, b === l.head ? 'ok' : '')));
      }
      case 'checkout': case 'switch': {
        const mkb = a[2] === '-b' || a[2] === '-c', b = mkb ? a[3] : a[2];
        if (!b) return R(o('fatal: missing branch name', 'err'));
        if (b === '--' || (!mkb && l.work[b] !== undefined)) { const f = b === '--' ? a[3] : b; if (l.index[f] === undefined) return R(o('error: pathspec did not match', 'err')); l.work[f] = l.index[f]; return R(o('Updated 1 path from the index'), 1, 'files'); }
        if (l.merging) return R(o('error: you need to resolve your current index first', 'err'));
        if (mkb) {
          if (l.branches[b]) return R([o(`fatal: a branch named '${b}' already exists`, 'err'), tips('Pindah ke sana dengan git checkout ' + b)]);
          if (!/^[\w][\w./-]*$/.test(b)) return R([o(`fatal: '${b}' is not a valid branch name`, 'err'), tips('Pakai huruf, angka, tanda hubung, dan garis miring. Tanpa spasi.')]);
          l.branches[b] = [...cur]; l.head = b; return R(o(`Switched to a new branch '${b}'`));
        }
        if (!l.branches[b]) { if (g.remote[b]) { setBranch(b, [...g.remote[b]]); return R(o(`Switched to a new branch '${b}'`), 1, 'files'); } return R([o(`error: pathspec '${b}' did not match any file(s) known to git`, 'err'), tips('Mau bikin branch baru? Tambahkan -b.')]); }
        if (b === l.head) return R(o(`Already on '${b}'`));
        const tgt = tip(l.branches[b]), mine = [...new Set([...changed(head, l.work), ...changed(head, l.index)])], clash = mine.filter(f => tgt[f] !== head[f]);
        if (clash.length) return R([o('error: Your local changes to the following files would be overwritten by checkout:', 'err'), ...clash.map(f => o('        ' + f, 'err')), tips('Commit dulu perubahanmu, baru pindah branch.')]);
        const w = cp(tgt), ix = cp(tgt); mine.forEach(f => { w[f] = l.work[f]; ix[f] = l.index[f]; }); l.head = b; l.work = w; l.index = ix;
        return R(o(`Switched to branch '${b}'`), 1, 'files');
      }
      case 'add': {
        if (!a[2]) return R([o('Nothing specified, nothing added.'), tips('git add . untuk semua, atau sebut nama filenya.')]);
        const fs = ['.', '-A', '--all', '*'].includes(a[2]) ? Object.keys(l.work) : a.slice(2);
        const bad = fs.find(f => l.work[f] === undefined); if (bad) return R(o(`fatal: pathspec '${bad}' did not match any files`, 'err'));
        const ch = fs.filter(f => l.index[f] !== l.work[f]); fs.forEach(f => l.index[f] = l.work[f]); if (l.merging) l.merging.bad = l.merging.bad.filter(f => !fs.includes(f));
        return R(ch.length || l.merging ? [] : tips('Tidak ada perubahan baru. Sudah disimpan (⌘S) di VS Code?'));
      }
      case 'commit': {
        const i = a.findIndex(x => x === '-m' || x === '-am'), msg = i > 0 ? a[i + 1] : '';
        if (a[i] === '-am') l.index = cp(l.work);
        if (l.merging && l.merging.bad.length) return R([o('error: Committing is not possible because you have unmerged files.', 'err'), tips('Betulkan konfliknya di VS Code, simpan, lalu git add.')]);
        if (!changed(head, l.index).length && !l.merging) return R(changed(l.index, l.work).length ? [o('no changes added to commit', 'err'), tips('Pilih dulu perubahannya dengan git add .')] : [o('nothing to commit, working tree clean'), tips('Belum ada perubahan tersimpan. Edit file di VS Code lalu ⌘S.')]);
        if (i < 0 && !l.merging) return R([o('Aborting commit due to empty commit message.', 'err'), tips('Tulis pesannya: git commit -m "Ganti judul hero"')]);
        if (i > 0 && !msg) return R(o("error: switch `m' requires a value", 'err'));
        const m = msg || 'Merge main ke ' + l.head, id = mk(l.index, m, S.name), n = changed(head, l.index).length;
        cur.push(...(l.merging ? ahead(l.merging.list, cur) : []), id); l.merging = null;
        const r = [o(`[${l.head} ${id}] ${m}`), o(` ${n} file${n === 1 ? '' : 's'} changed`)];
        if (l.head === 'main') r.push(tips('Kamu commit di main. Tenang, belum terkirim. Selamatkan dengan git checkout -b nama-branch.'));
        return R(r, 2, l.head === 'main' ? 'commitmain' : 'commit');
      }
      case 'push': {
        const ups = a.includes('-u') || a.includes('--set-upstream'), names = a.slice(2).filter(x => !x.startsWith('-')), b = names[1] || l.head;
        if (!l.branches[b]) return R(o(`error: src refspec ${b} does not match any`, 'err'));
        if (b === 'main') { if (!ahead(l.branches.main, g.remote.main).length) return R(o('Everything up-to-date')); return R([o('remote: error: GH006: Protected branch update failed for refs/heads/main.', 'err'), o(' ! [remote rejected] main -> main (protected branch hook declined)', 'err'), tips('main dikunci. Bikin branch: git checkout -b fix/nama, lalu push branch itu.')], 2, 'pushmain'); }
        if (!g.remote[b] && !ups && names.length < 2) return R([o(`fatal: The current branch ${b} has no upstream branch.`, 'err'), o('To push the current branch and set the remote as upstream, use'), o(`    git push -u origin ${b}`)]);
        const rem = g.remote[b]; if (rem && eq(rem, l.branches[b])) return R(o('Everything up-to-date'));
        if (names[0] && names[0] !== 'origin') return R(o(`fatal: '${names[0]}' does not appear to be a git repository`, 'err'));
        g.remote[b] = [...l.branches[b]];
        return R([o('To https://github.com/loopwork/warung-web.git'), o(` ${rem ? '  ' + last(rem) + '..' + last(l.branches[b]) : '* [new branch]'}      ${b} -> ${b}`, 'ok'), ...(rem ? [] : [tips('Lanjut ke GitHub di Chrome untuk membuka pull request.')])], 3, 'push:' + b);
      }
      case 'fetch': return R(o('From https://github.com/loopwork/warung-web'), 2);
      case 'pull': case 'merge': {
        if (l.merging) return R(o('error: Merging is not possible because you have unmerged files.', 'err'));
        const names = a.slice(2).filter(x => !x.startsWith('-')); let src, lab;
        if (s === 'pull') { lab = names[1] || (names[0] && names[0] !== 'origin' ? names[0] : l.head); src = g.remote[lab]; if (!src) return R([o('There is no tracking information for the current branch.', 'err'), tips('Untuk mengambil main terbaru: git pull origin main')]); }
        else { lab = names[0]; src = lab === 'origin/main' ? g.remote.main : l.branches[lab]; if (!src) return R(o(`merge: ${lab || ''} - not something we can merge`, 'err')); }
        if (!ahead(src, cur).length) return R(o('Already up to date.'), 2);
        if (dirty()) return R([o('error: Your local changes would be overwritten by merge. Aborting', 'err'), tips('Commit dulu perubahanmu.')]);
        const n = ahead(src, cur).length;
        if (!ahead(cur, src).length) { l.branches[l.head] = [...src]; l.work = cp(tip(src)); l.index = cp(tip(src)); return R([o('Updating ' + last(cur) + '..' + last(src)), o('Fast-forward', 'ok'), o(` ${changed(head, l.work).join(', ')} | ${n} commit baru`)], 3, 'files'); }
        const m = merge(cur, src, 'HEAD', lab.replace('origin/', '')); l.work = m.files;
        if (m.bad.length) { l.index = cp(head); for (const f in m.files) if (!m.bad.includes(f)) l.index[f] = m.files[f]; l.merging = { list: [...src], bad: m.bad }; return R([...m.bad.map(f => o('CONFLICT (content): Merge conflict in ' + f, 'err')), o('Automatic merge failed; fix conflicts and then commit the result.', 'err'), tips('Buka filenya di VS Code. Pilih kode yang benar, hapus tanda <<<<<<< ======= >>>>>>>.')], 3, 'files'); }
        l.index = cp(m.files); cur.push(...ahead(src, cur), mk(m.files, `Merge ${lab} ke ${l.head}`, S.name)); return R([o("Merge made by the 'ort' strategy.", 'ok')], 3, 'files');
      }
      case 'diff': { const st = a.includes('--staged') || a.includes('--cached'), A = st ? head : l.index, B = st ? l.index : l.work, fs = changed(A, B); return R(fs.length ? fs.flatMap(f => [o('diff --git a/' + f + ' b/' + f, 'dir'), ...diffLines(A[f], B[f]).map(([k, t]) => o(k + t, k === '+' ? 'ok' : k === '-' ? 'err' : ''))]) : tips('Tidak ada perbedaan.')); }
      case 'ac': if (!bakat('ac')) return R([o("git: 'ac' is not a git command. See 'git --help'.", 'err'), tips('Alias ini terbuka kalau skill Git-mu mencapai 25.')]); { const p = git(['git', 'add', '.'], R), q = git(['git', 'commit', '-m', a[2] || ''], R); return { ...q, out: [...p.out, ...q.out] }; }
      case 'show': { const c = Object.values(g.commits).find(x => cur.includes(x.id) && a[2] && x.id.startsWith(a[2])) || g.commits[last(cur)], i = cur.indexOf(c.id), A = i > 0 ? g.commits[cur[i - 1]].files : {}; return R([o('commit ' + c.id), o('Author: ' + c.who), o('    ' + c.msg), ...changed(A, c.files).flatMap(f => [o('--- ' + f, 'dim'), ...diffLines(A[f], c.files[f]).slice(0, 26).map(([k, t]) => o(k + ' ' + t, k === '+' ? 'ok' : k === '-' ? 'err' : ''))])]); }
      case 'revert': {
        if (!a[2]) return R([o('fatal: empty commit set passed', 'err'), tips('Sebutkan kode commit-nya. Lihat di git log.')]); if (dirty() || l.merging) return R([o('error: your local changes would be overwritten by revert.', 'err'), tips('Commit atau pulihkan dulu perubahanmu.')]); const id = a[2] === 'HEAD' ? last(cur) : cur.find(x => x.startsWith(a[2])); if (!id || a[2].length < 4 && a[2] !== 'HEAD') return R(o('fatal: bad revision ' + a[2], 'err')); const i = cur.indexOf(id); if (i < 1) return R(o('error: commit ini tidak punya induk', 'err'));
        const A = g.commits[id].files, O = g.commits[cur[i - 1]].files, F = cp(head), bad = []; for (const f of changed(O, A)) { const r = diff3(A[f] || '', head[f] || '', O[f] || '', 'HEAD', 'induk ' + id); F[f] = r.text; if (r.bad) bad.push(f); if (O[f] === undefined && !r.bad) delete F[f]; } if (bad.length) return R([o('error: could not revert ' + id, 'err'), tips('Perubahan sesudahnya menyentuh baris yang sama.')]);
        cur.push(mk(F, `Revert "${g.commits[id].msg}"`, S.name)); l.index = cp(F); l.work = cp(F); return R([o(`[${l.head} ${last(cur)}] Revert "${g.commits[id].msg}"`, 'ok'), tips('Commit baru dibuat, isinya kebalikan dari ' + id + '. Tinggal push.')], 2, 'files');
      }
      case 'log': if (l) S.tk && (S.tk.lihat = 1); return R([...cur].reverse().slice(0, 10).map(id => o(id + '  ' + g.commits[id].msg + '  (' + g.commits[id].who + ')')));
      case 'restore': { const st = a.includes('--staged'), f = a.filter(x => !x.startsWith('-'))[2]; const fs = f === '.' ? Object.keys(l.work) : [f]; if (!fs.every(x => l.work[x] !== undefined)) return R(o(`error: pathspec '${f || ''}' did not match any file(s)`, 'err')); fs.forEach(x => st ? l.index[x] = head[x] : l.work[x] = l.index[x]); return R([], 1, 'files'); }
      case 'stash': case 'rebase': case 'reset': return R(tips(`git ${s} dipelajari di bab berikutnya. Untuk sekarang, commit dulu saja.`), 0);
      default: return R([o(`git: '${s}' is not a git command. See 'git --help'.`, 'err'), tips('Cek ejaannya, atau ketik help.')]);
    }
  }
  function complete(line) {
    const w = line.split(' ').pop(); if (!w) return line;
    const pool = [...(ls(S.cwd) || []), ...(L() ? Object.keys(L().branches) : []), 'status', 'checkout', 'commit', 'clone', 'install'];
    const m = pool.filter(x => x.startsWith(w)); return m.length ? line.slice(0, line.length - w.length) + m[0] : line;
  }
  return { init, run, tip, merge, ahead, changed, canMerge, mergePR, pushAs, diffLines, complete, user, last, eq, REPO };
})();
