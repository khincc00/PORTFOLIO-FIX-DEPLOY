/**
 * lib/downloads-revalidate.ts
 * Pemeriksaan untuk POST /api/revalidate/downloads (dipisah dari route supaya mudah dites).
 *
 * Dua cara memanggil, keduanya memakai rahasia yang sama (DOWNLOADS_REVALIDATE_TOKEN):
 * 1. Manual / skrip:  Authorization: Bearer <token>
 * 2. Webhook GitHub repo khincc00/apps-plugin (event "Releases"), Secret = <token>.
 *    GitHub menandatangani isi request di header X-Hub-Signature-256.
 */
import { createHmac, timingSafeEqual } from 'crypto'

// Bandingkan dua string dengan waktu yang tetap, supaya tidak bisa ditebak dari lama respons
function safeEqual(given: string, expected: string): boolean {
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function bearerMatches(authorization: string | null, secret: string): boolean {
  if (!secret || !authorization?.startsWith('Bearer ')) return false
  return safeEqual(authorization.slice(7).trim(), secret)
}

// X-Hub-Signature-256: "sha256=<hex HMAC-SHA256 dari body mentah>"
export function githubSignatureMatches(body: string, signature: string | null, secret: string): boolean {
  if (!secret || !signature?.startsWith('sha256=')) return false
  const expected = 'sha256=' + createHmac('sha256', secret).update(body, 'utf8').digest('hex')
  return safeEqual(signature, expected)
}

// Aksi release yang mengubah isi halaman /download
const RELEASE_ACTIONS = new Set(['published', 'released', 'edited', 'deleted', 'unpublished', 'created', 'prereleased'])

/** Event webhook mana yang perlu membuat ulang halaman. "ping" (saat webhook dibuat) cukup dijawab OK. */
export function webhookShouldRevalidate(event: string | null, body: string): boolean {
  if (event !== 'release') return false
  try {
    const action = (JSON.parse(body) as { action?: unknown }).action
    return typeof action === 'string' && RELEASE_ACTIONS.has(action)
  } catch {
    return false
  }
}
