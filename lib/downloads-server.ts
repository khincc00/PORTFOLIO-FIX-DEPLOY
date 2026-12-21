/**
 * lib/downloads-server.ts
 * Mengambil daftar release dari GitHub untuk halaman /download. Hanya untuk server.
 *
 * Release baru di github.com/khincc00/apps-plugin otomatis muncul di website,
 * paling lama 10 menit setelah dibuat (lihat `revalidate`). Tidak perlu edit kode.
 * Supaya langsung muncul: POST /api/revalidate/downloads (lihat route itu), atau webhook GitHub ke URL yang sama.
 * Token GitHub opsional (DOWNLOADS_GITHUB_TOKEN); tanpa token, batas GitHub 60 permintaan/jam per server,
 * cukup karena hasilnya di-cache.
 */
import { DOWNLOADS_REPO, groupDownloads, type DownloadGroup, type GithubRelease } from '@/lib/downloads'

export const DOWNLOADS_REVALIDATE = 600

export async function getDownloadGroups(): Promise<DownloadGroup[] | null> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  }
  const token = process.env.DOWNLOADS_GITHUB_TOKEN
  if (token) headers.Authorization = `Bearer ${token}`

  try {
    const res = await fetch(`https://api.github.com/repos/${DOWNLOADS_REPO}/releases?per_page=100`, {
      headers,
      next: { revalidate: DOWNLOADS_REVALIDATE, tags: ['downloads'] },
    })
    if (!res.ok) {
      console.error('Gagal membaca release GitHub:', res.status)
      return null
    }
    return groupDownloads((await res.json()) as GithubRelease[])
  } catch (error) {
    // Halaman tetap tampil dengan tautan cadangan ke halaman Releases
    console.error('Gagal membaca release GitHub:', error)
    return null
  }
}
