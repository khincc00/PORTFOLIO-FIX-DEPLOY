/**
 * lib/news-daily.ts
 * Validasi dan penyusunan berita harian otomatis (dipanggil lewat POST /api/news/daily).
 *
 * File ini TIDAK mengakses database dan tidak memakai kode khusus server,
 * supaya mudah diuji. Penulisan ke database ada di app/api/news/daily/route.ts.
 */
import { slugify } from '@/lib/news'

export interface DailyNewsItem {
  title: string
  summary: string // ringkasan singkat, teks biasa
  paragraphs: string[] // isi berita, tiap item satu paragraf, teks biasa
  source_name: string // nama sumber, contoh "GitHub Trending"
  source_url: string // link ke sumber asli (https)
  category?: string
  tags?: string[]
}

export const DAILY_NEWS_MAX_ITEMS = 2

const LIMITS = {
  title: 200,
  summary: 300,
  paragraph: 2000,
  paragraphs: 12,
  sourceName: 80,
  category: 40,
  tags: 8,
  tag: 30,
}

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const str = (value: unknown, max: number) =>
  typeof value === 'string' ? value.trim().slice(0, max) : ''

/**
 * Periksa body JSON dari permintaan. Mengembalikan daftar item yang sudah dirapikan,
 * atau pesan error (teks Indonesia) kalau ada isian yang tidak sesuai.
 */
export function validateDailyNews(
  body: unknown
): { items: DailyNewsItem[] } | { error: string } {
  const raw = (body as { items?: unknown } | null)?.items
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > DAILY_NEWS_MAX_ITEMS)
    return { error: `items harus berisi 1 sampai ${DAILY_NEWS_MAX_ITEMS} berita.` }

  const items: DailyNewsItem[] = []
  for (const [i, entry] of raw.entries()) {
    const e = (entry || {}) as Record<string, unknown>
    const title = str(e.title, LIMITS.title)
    if (!title) return { error: `Berita ke-${i + 1}: title wajib diisi.` }

    const summary = str(e.summary, LIMITS.summary)
    if (!summary) return { error: `Berita ke-${i + 1}: summary wajib diisi.` }

    const paragraphs = Array.isArray(e.paragraphs)
      ? e.paragraphs.map((p) => str(p, LIMITS.paragraph)).filter(Boolean)
      : []
    if (paragraphs.length < 1 || paragraphs.length > LIMITS.paragraphs)
      return { error: `Berita ke-${i + 1}: paragraphs harus berisi 1 sampai ${LIMITS.paragraphs} paragraf.` }

    const sourceName = str(e.source_name, LIMITS.sourceName)
    if (!sourceName) return { error: `Berita ke-${i + 1}: source_name wajib diisi.` }

    const sourceUrl = str(e.source_url, 2048)
    let parsed: URL | null = null
    try {
      parsed = new URL(sourceUrl)
    } catch {
      parsed = null
    }
    if (!parsed || parsed.protocol !== 'https:')
      return { error: `Berita ke-${i + 1}: source_url harus berupa link https.` }

    const tags = Array.isArray(e.tags)
      ? e.tags.map((t) => str(t, LIMITS.tag)).filter(Boolean).slice(0, LIMITS.tags)
      : []

    items.push({
      title,
      summary,
      paragraphs,
      source_name: sourceName,
      source_url: parsed.toString(),
      category: str(e.category, LIMITS.category) || undefined,
      tags,
    })
  }
  return { items }
}

/**
 * Ubah satu item menjadi baris untuk tabel `news`.
 * Isi HTML dibuat dari teks biasa dengan escape, jadi tidak ada markup dari sumber yang ikut masuk.
 * `dateKey` (YYYY-MM-DD, zona WITA) dipakai di slug supaya berita harian mudah dikenali
 * dan tidak terbit dua kali pada hari yang sama.
 */
export function buildDailyNewsRow(item: DailyNewsItem, index: number, dateKey: string, publishedAt: string) {
  const base = slugify(item.title).slice(0, 100) || `berita-${index + 1}`
  const body = item.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')
  const source = `<p>Sumber: <a href="${escapeHtml(item.source_url)}" target="_blank" rel="nofollow noopener noreferrer">${escapeHtml(item.source_name)}</a></p>`
  return {
    title: item.title,
    slug: `${dateKey}-${base}`,
    excerpt: item.summary,
    content: body + source,
    cover_image: null as string | null, // diisi route setelah gambar disimpan
    category: item.category || 'Update',
    tags: item.tags || [],
    status: 'published' as const,
    published_at: publishedAt,
    updated_at: publishedAt,
  }
}

/**
 * Cari gambar utama halaman dari meta og:image (atau twitter:image) dalam HTML sumber.
 * Hanya menerima link https. Mengembalikan null kalau tidak ada.
 */
export function extractOgImage(html: string, baseUrl: string): string | null {
  const tags = html.match(/<meta\s[^>]*>/gi) || []
  // og:image lebih diutamakan daripada twitter:image
  const og: string[] = []
  const twitter: string[] = []
  for (const tag of tags) {
    const key = tag.match(/(?:property|name)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase()
    const content = tag.match(/content\s*=\s*["']([^"']+)["']/i)?.[1]
    if (!content) continue
    if (key === 'og:image' || key === 'og:image:secure_url') og.push(content.replace(/&amp;/g, '&'))
    else if (key === 'twitter:image') twitter.push(content.replace(/&amp;/g, '&'))
  }
  for (const c of [...og, ...twitter]) {
    try {
      const u = new URL(c, baseUrl)
      if (u.protocol === 'https:') return u.toString()
    } catch {
      // abaikan link yang tidak valid
    }
  }
  return null
}

/** Tanggal YYYY-MM-DD menurut zona WITA (Asia/Makassar, UTC+8). */
export function witaDateKey(now: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}
