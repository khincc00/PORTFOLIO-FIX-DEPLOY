/**
 * app/download/page.tsx → halaman DOWNLOAD (https://khincreator.com/download)
 * Daftar installer aplikasi & plugin, diambil otomatis dari GitHub Releases repo khincc00/apps-plugin.
 * Satu release = satu kartu produk. Kategori & platform dibaca dari isi release (lihat lib/downloads.ts).
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import SiteHeader from '@/components/SiteHeader'
import { DOWNLOADS_RELEASES_URL, formatSize, type DownloadGroup, type DownloadItem } from '@/lib/downloads'
import { getDownloadGroups } from '@/lib/downloads-server'
import './download.css'

// Dibuat ulang paling lama tiap 10 menit, jadi release baru otomatis muncul
export const revalidate = 600

export const metadata: Metadata = {
  title: 'Download',
  description: 'Download apps and plugins by Khincc Studio for macOS and Windows.',
  alternates: { canonical: '/download' },
  openGraph: { title: 'Download | Khincc Studio', url: '/download' },
}

const KIND_LABEL = { app: 'Apps', plugin: 'Plugins' } as const

const groupId = (g: DownloadGroup) =>
  `dl-${g.kind}-${g.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`

function DownloadCard({ item }: { item: DownloadItem }) {
  return (
    <li className="dl-card">
      <div className="dl-card-head">
        <h3>{item.title}</h3>
        {item.version && <span className="dl-version">v{item.version}</span>}
      </div>
      {item.platform && <p className="dl-platform">{item.platform}</p>}
      <div className="dl-files">
        {item.files.map((f) => (
          <a key={f.name} className={`dl-button dl-${f.os}`} href={f.url} rel="noopener" download>
            <span className="dl-button-label">
              <span aria-hidden="true">↓</span> {f.label}
            </span>
            <span className="dl-size">{formatSize(f.size)}</span>
          </a>
        ))}
      </div>
      <a className="dl-notes" href={item.pageUrl} target="_blank" rel="noopener noreferrer">
        Catatan rilis ↗
      </a>
    </li>
  )
}

export default async function DownloadPage() {
  const groups = await getDownloadGroups()

  return (
    <main className="studio">
      <SiteHeader />

      <section className="dl-head section-wrap">
        <p className="eyebrow">Download</p>
        <h1>
          Apps &amp; Plugins<span>.</span>
        </h1>
        <p>
          Installer resmi Khincc Studio untuk macOS dan Windows. Beberapa produk memerlukan license key — dapatkan
          lewat <Link href="/#contact">kontak social media saya</Link>.
        </p>
        {groups && groups.length > 0 && (
          <nav className="dl-jump" aria-label="Kategori">
            {groups.map((g) => (
              <a key={groupId(g)} href={`#${groupId(g)}`}>
                {KIND_LABEL[g.kind]} · {g.label}
              </a>
            ))}
          </nav>
        )}
      </section>

      {!groups || groups.length === 0 ? (
        <p className="dl-empty">
          Daftar unduhan sedang tidak bisa dimuat.{' '}
          <a href={DOWNLOADS_RELEASES_URL} target="_blank" rel="noopener noreferrer">
            Buka semua rilis di GitHub ↗
          </a>
        </p>
      ) : (
        groups.map((g) => (
          <section className="dl-group" key={groupId(g)} aria-labelledby={groupId(g)}>
            <h2 className="dl-group-title" id={groupId(g)}>
              <span>{KIND_LABEL[g.kind]}</span> {g.label}
            </h2>
            <ul className="dl-grid">
              {g.items.map((item) => (
                <DownloadCard key={item.tag} item={item} />
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  )
}
