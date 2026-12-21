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
import { buildDailyNewsRow, validateDailyNews, witaDateKey } from '@/lib/news-daily'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

const expectedToken = process.env.NEWS_DAILY_TOKEN || ''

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
    .select('slug')
    .in('slug', rows.map((r) => r.slug))
  if (lookupError) return NextResponse.json({ error: lookupError.message }, { status: 500 })
  const taken = new Set((existing || []).map((r) => r.slug))
  const toInsert = rows.filter((r) => !taken.has(r.slug))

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

  return NextResponse.json({
    created: created.map((r) => ({ id: r.id, slug: r.slug })),
    skipped: rows.filter((r) => taken.has(r.slug)).map((r) => r.slug),
  })
}
