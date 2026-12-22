/**
 * lib/downloads.ts
 * Mengubah data GitHub Releases (repo khincc00/apps-plugin) menjadi daftar unduhan untuk /download.
 * Tidak memakai jaringan, jadi aman dipakai di server maupun browser dan mudah dites.
 *
 * Setiap release = satu produk. Isi release memuat baris:
 *   **Kategori:** App · Audio
 *   **Platform:** macOS · Windows
 * Kategori dipakai untuk mengelompokkan kartu, platform ditampilkan sebagai keterangan.
 */

export const DOWNLOADS_REPO = 'khincc00/apps-plugin'
export const DOWNLOADS_RELEASES_URL = `https://github.com/${DOWNLOADS_REPO}/releases`

// Bentuk data dari GitHub API (hanya field yang dipakai)
export type GithubAsset = { name: string; size: number; browser_download_url: string; download_count?: number }
export type GithubRelease = {
  tag_name: string
  name: string | null
  body: string | null
  html_url: string
  published_at: string | null
  draft?: boolean
  prerelease?: boolean
  assets: GithubAsset[]
}

export type DownloadOs = 'macos' | 'windows' | 'android' | 'obs' | 'other'

export type DownloadFile = {
  name: string
  url: string
  size: number
  os: DownloadOs
  label: string // contoh "macOS · .dmg"
}

export type DownloadItem = {
  tag: string
  title: string
  version: string | null
  kind: 'app' | 'plugin'
  category: string // contoh "Audio (MG Designs)"
  platform: string | null
  publishedAt: string | null
  pageUrl: string
  files: DownloadFile[]
}

export type DownloadGroup = { label: string; kind: 'app' | 'plugin'; items: DownloadItem[] }

// Ambil isi baris "**Nama:** isi" dari teks release
function field(body: string, name: string): string | null {
  const match = body.match(new RegExp(`\\*\\*${name}:\\*\\*\\s*(.+)`, 'i'))
  return match ? match[1].trim() : null
}

// "mg-pro-comp-v1.0.0" → "1.0.0"
export function versionFromTag(tag: string): string | null {
  const match = tag.match(/-v(\d[\w.]*)$/)
  return match ? match[1] : null
}

// Tebak platform dari nama file installer
export function detectOs(fileName: string): DownloadOs {
  const n = fileName.toLowerCase()
  if (n.endsWith('.lua')) return 'obs'
  if (n.endsWith('.apk')) return 'android'
  if (/win/.test(n) || n.endsWith('.exe')) return 'windows'
  if (/mac/.test(n) || n.endsWith('.dmg') || n.endsWith('.pkg')) return 'macos'
  return 'other'
}

const OS_LABEL: Record<DownloadOs, string> = { macos: 'macOS', windows: 'Windows', android: 'Android', obs: 'OBS Script', other: 'File' }
const OS_ORDER: DownloadOs[] = ['macos', 'windows', 'android', 'obs', 'other']

// GitHub mengganti spasi di nama file jadi titik: "MG.PRO.COMP-1.0.0-Windows.zip"
const extOf = (name: string) => {
  const match = name.match(/\.[a-z0-9]+$/i)
  return match ? match[0].toLowerCase() : ''
}

export function toDownloadItem(release: GithubRelease): DownloadItem {
  const body = release.body || ''
  const rawCategory = field(body, 'Kategori') || 'Lainnya'
  // "App · Audio" → kind app, kategori "Audio"; "Plugin · OBS" → kind plugin, kategori "OBS"
  const [head, ...rest] = rawCategory.split('·').map((s) => s.trim())
  const kind: 'app' | 'plugin' = /^plugin/i.test(head) ? 'plugin' : 'app'
  const category = rest.join(' · ') || head
  const version = versionFromTag(release.tag_name)
  const name = (release.name || release.tag_name).trim()
  // Judul tanpa nomor versi (versi tampil terpisah): "MG Pro Comp 1.0.0" → "MG Pro Comp",
  // "RIMA Plugins 2.0.0 (RIMA MUSIC)" → "RIMA Plugins (RIMA MUSIC)"
  const title = version
    ? name.replace(new RegExp(`\\s+v?${version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=\\s|$)`), '').trim() || name
    : name

  const files = release.assets
    .map((a) => {
      const os = detectOs(a.name)
      return { name: a.name, url: a.browser_download_url, size: a.size, os, label: `${OS_LABEL[os]} · ${extOf(a.name)}` }
    })
    .sort((a, b) => OS_ORDER.indexOf(a.os) - OS_ORDER.indexOf(b.os) || a.name.localeCompare(b.name))

  // Kalau dua file punya label sama (contoh app + driver, keduanya "macOS · .dmg"), pakai nama filenya
  // tanpa versi: "AVHubDriver-3.0.0.dmg" → "AVHubDriver · .dmg"
  const count = new Map<string, number>()
  for (const f of files) count.set(f.label, (count.get(f.label) || 0) + 1)
  for (const f of files) {
    if (count.get(f.label)! > 1) {
      const base = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_.\s]*v?\d+(\.\d+)+.*$/i, '').replace(/[._]+/g, ' ').trim()
      f.label = `${base || f.name} · ${extOf(f.name)}`
    }
  }

  return {
    tag: release.tag_name,
    title,
    version,
    kind,
    category,
    platform: field(body, 'Platform'),
    publishedAt: release.published_at,
    pageUrl: release.html_url,
    files,
  }
}

// Bandingkan dua versi "1.10.0" vs "1.9.2" secara numerik. Hasil > 0 bila a lebih baru.
export function compareVersions(a: string | null, b: string | null): number {
  const pa = (a || '0').split(/[.\-]/).map((p) => parseInt(p, 10) || 0)
  const pb = (b || '0').split(/[.\-]/).map((p) => parseInt(p, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0)
    if (diff !== 0) return diff
  }
  return 0
}

// Hanya simpan versi terbaru tiap produk (produk = kategori + judul tanpa versi)
export function keepLatestPerProduct(items: DownloadItem[]): DownloadItem[] {
  const latest = new Map<string, DownloadItem>()
  for (const item of items) {
    const key = `${item.kind}|${item.category}|${item.title}`
    const current = latest.get(key)
    if (!current) {
      latest.set(key, item)
      continue
    }
    const newer =
      compareVersions(item.version, current.version) > 0 ||
      (compareVersions(item.version, current.version) === 0 &&
        (item.publishedAt || '') > (current.publishedAt || ''))
    if (newer) latest.set(key, item)
  }
  return [...latest.values()]
}

// Ubah daftar release jadi kelompok: semua Apps dulu, lalu Plugins; di dalamnya urut nama.
// Tiap produk hanya tampil sekali, dengan versi terbaru.
export function groupDownloads(releases: GithubRelease[]): DownloadGroup[] {
  const items = keepLatestPerProduct(
    releases.filter((r) => !r.draft && !r.prerelease && r.assets.length > 0).map(toDownloadItem),
  )
  const groups = new Map<string, DownloadGroup>()
  for (const item of items) {
    const key = `${item.kind}|${item.category}`
    if (!groups.has(key)) groups.set(key, { label: item.category, kind: item.kind, items: [] })
    groups.get(key)!.items.push(item)
  }
  return [...groups.values()]
    .map((g) => ({ ...g, items: g.items.sort((a, b) => a.title.localeCompare(b.title)) }))
    .sort((a, b) => (a.kind === b.kind ? a.label.localeCompare(b.label) : a.kind === 'app' ? -1 : 1))
}

// 24083058 → "23 MB", 418000 → "408 KB"
export function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const mb = bytes / (1024 * 1024)
    return `${mb >= 10 ? Math.round(mb) : mb.toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}
