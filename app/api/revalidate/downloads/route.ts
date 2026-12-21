/**
 * app/api/revalidate/downloads/route.ts → POST /api/revalidate/downloads
 * Membuat ulang halaman /download SEKARANG (tanpa menunggu cache 10 menit), dipakai setelah
 * membuat/mengubah release di github.com/khincc00/apps-plugin.
 *
 * Otentikasi (rahasia DOWNLOADS_REVALIDATE_TOKEN, lihat lib/downloads-revalidate.ts):
 *   curl -X POST https://khincreator.com/api/revalidate/downloads -H "Authorization: Bearer <token>"
 * atau webhook GitHub (event Releases, content type application/json, Secret = token).
 */
import { revalidatePath, revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'
import { bearerMatches, githubSignatureMatches, webhookShouldRevalidate } from '@/lib/downloads-revalidate'

export const dynamic = 'force-dynamic'

const secret = process.env.DOWNLOADS_REVALIDATE_TOKEN || ''

function revalidateDownloads() {
  revalidateTag('downloads') // cache data GitHub Releases (lib/downloads-server.ts)
  revalidatePath('/download') // halaman yang sudah jadi
}

export async function POST(req: Request) {
  if (!secret) {
    return NextResponse.json({ error: 'DOWNLOADS_REVALIDATE_TOKEN belum diatur di server.' }, { status: 503 })
  }

  const event = req.headers.get('x-github-event')
  if (event) {
    // Request dari webhook GitHub: verifikasi tanda tangan atas body mentah
    const body = await req.text()
    if (!githubSignatureMatches(body, req.headers.get('x-hub-signature-256'), secret)) {
      return NextResponse.json({ error: 'Tanda tangan webhook tidak valid.' }, { status: 401 })
    }
    if (!webhookShouldRevalidate(event, body)) {
      return NextResponse.json({ ok: true, revalidated: false, event })
    }
    revalidateDownloads()
    return NextResponse.json({ ok: true, revalidated: true, event })
  }

  if (!bearerMatches(req.headers.get('authorization'), secret)) {
    return NextResponse.json({ error: 'Token tidak valid.' }, { status: 401 })
  }
  revalidateDownloads()
  return NextResponse.json({ ok: true, revalidated: true })
}
