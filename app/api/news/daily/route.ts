/**
 * app/api/news/daily/route.ts → POST /api/news/daily
 * Menerbitkan 1–2 berita harian otomatis. Dipanggil oleh jadwal harian (jam 06:00 WITA),
 * bukan dari browser. Otentikasi memakai token rahasia di header:
 *   Authorization: Bearer <NEWS_DAILY_TOKEN>
 *
 * Berita yang slug-nya sudah ada (sudah terbit hari ini) dilewati, jadi aman dipanggil ulang.
 */
import { timingSafeEqual } from 'crypto'
import { NextResponse } from 'next/server'
import { supabaseAdmin, isAdminDbConfigured, adminDbMissingMessage } from '@/lib/supabase-admin'
import { revalidateNews } from '@/lib/news-admin'
import { trySyncPublishedContent } from '@/lib/github-sync'
import { buildDailyNewsRow, extractOgImage, validateDailyNews, witaDateKey } from '@/lib/news-daily'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const expectedToken = process.env.NEWS_DAILY_TOKEN || ''
const COVER_BUCKET = 'news-images'
const COVER_MAX_BYTES = 5 * 1024 * 1024

// Ambil gambar utama dari halaman sumber, simpan ke bucket news-images, dan kembalikan link publiknya.
// Gagal di langkah mana pun → null (berita tetap terbit tanpa gambar).
async function storeCover(sourceUrl: string, slug: string): Promise<string | null> {
  try {
    const page = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(8000),
      redirect: 'follow',
      headers: { 'user-agent': 'KhinccNewsFetcher/1.0' },
    })
    if (!page.ok) return null
    const html = (await page.text()).slice(0, 500_000)
    const imageUrl = extractOgImage(html, page.url || sourceUrl)
    if (!imageUrl) return null

    const img = await fetch(imageUrl, {
      signal: AbortSignal.timeout(8000),
      headers: { 'user-agent': 'KhinccNewsFetcher/1.0' },
    })
    const type = img.headers.get('content-type') || ''
    if (!img.ok || !type.startsWith('image/')) return null
    const buf = Buffer.from(await img.arrayBuffer())
    if (buf.length === 0 || buf.length > COVER_MAX_BYTES) return null

    const ext = type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : type.includes('gif') ? 'gif' : 'jpg'
    const path = `daily/${slug}.${ext}`
    const { error } = await supabaseAdmin.storage
      .from(COVER_BUCKET)
      .upload(path, buf, { contentType: type, upsert: true })
    if (error) return null
    return supabaseAdmin.storage.from(COVER_BUCKET).getPublicUrl(path).data.publicUrl
  } catch {
    return null
  }
}

// Bandingkan token dengan waktu yang tetap, supaya tidak bisa ditebak dari lama respons
function tokenMatches(given: string) {
  const a = Buffer.from(given)
  const b = Buffer.from(expectedToken)
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function POST(req: Request) {
  if (!expectedToken) {
    return NextResponse.json({ error: 'NEWS_DAILY_TOKEN belum diatur di server.' }, { status: 503 })
  }
  const header = req.headers.get('authorization') || ''
  const given = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!given || !tokenMatches(given)) {
    return NextResponse.json({ error: 'Token tidak valid.' }, { status: 401 })
  }
  if (!isAdminDbConfigured) {
    return NextResponse.json({ error: adminDbMissingMessage }, { status: 503 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Body harus berupa JSON.' }, { status: 400 })
  }

  const checked = validateDailyNews(body)
  if ('error' in checked) return NextResponse.json({ error: checked.error }, { status: 400 })

  const now = new Date()
  const publishedAt = now.toISOString()
  const dateKey = witaDateKey(now)
  const rows = checked.items.map((item, i) => buildDailyNewsRow(item, i, dateKey, publishedAt))

  // Lewati berita yang slug-nya sudah ada, supaya pemanggilan ulang tidak membuat dobel
  const { data: existing, error: lookupError } = await supabaseAdmin
    .from('news')
    .select('id,slug,cover_image')
    .in('slug', rows.map((r) => r.slug))
  if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 500 })
  const existingBySlug = new Map((existing || []).map((r) => [r.slug, r]))

  // Berita yang slug-nya sudah ada tidak diterbitkan ulang. Kalau gambarnya masih kosong, isi sekarang.
  const backfilled: string[] = []
  for (const [i, row] of rows.entries()) {
    const found = existingBySlug.get(row.slug)
    if (!found || found.cover_image) continue
    const cover = await storeCover(checked.items[i].source_url, row.slug)
    if (cover) {
      const { error } = await supabaseAdmin.from('news').update({ cover_image: cover }).eq('id', found.id)
      if (!error) backfilled.push(row.slug)
    }
  }

  const toInsert = rows.filter((r) => !existingBySlug.has(r.slug))
  for (const [i, row] of rows.entries()) {
    if (!existingBySlug.has(row.slug)) row.cover_image = await storeCover(checked.items[i].source_url, row.slug)
  }

  const created: { id: number; slug: string }[] = []
  if (toInsert.length) {
    const { data, error } = await supabaseAdmin
      .from('news')
      .insert(toInsert)
      .select('id,slug')
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    created.push(...(data || []))
    for (const row of created) revalidateNews(row.slug)
    await trySyncPublishedContent()
  }
  for (const slug of backfilled) revalidateNews(slug)

  return NextResponse.json({
    created: created.map((r) => ({ id: r.id, slug: r.slug })),
    skipped: rows.filter((r) => existingBySlug.has(r.slug)).map((r) => r.slug),
    cover_backfilled: backfilled,
  })
}
