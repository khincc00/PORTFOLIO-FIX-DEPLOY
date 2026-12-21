import { describe, expect, it } from 'vitest'
import { buildDailyNewsRow, extractOgImage, validateDailyNews, witaDateKey } from '@/lib/news-daily'

describe('extractOgImage', () => {
  it('mengambil og:image dan mengubah link relatif jadi absolut', () => {
    const html = '<head><meta name="twitter:image" content="https://x.test/tw.png"><meta property="og:image" content="/img/cover.jpg?a=1&amp;b=2"></head>'
    expect(extractOgImage(html, 'https://site.test/post')).toBe('https://site.test/img/cover.jpg?a=1&b=2')
  })

  it('memakai twitter:image kalau og:image tidak ada, dan menolak http', () => {
    expect(extractOgImage('<meta name="twitter:image" content="https://x.test/t.png">', 'https://a.test')).toBe('https://x.test/t.png')
    expect(extractOgImage('<meta property="og:image" content="http://x.test/a.png">', 'https://a.test')).toBeNull()
    expect(extractOgImage('<p>tidak ada</p>', 'https://a.test')).toBeNull()
  })
})

const valid = {
  title: 'Model AI baru rilis <b>hari ini</b>',
  summary: 'Ringkasan singkat berita.',
  paragraphs: ['Paragraf pertama & detail.', 'Paragraf kedua <script>x</script>.'],
  source_name: 'Sumber Contoh',
  source_url: 'https://example.com/berita',
  tags: ['AI', 'Teknologi'],
}

describe('validateDailyNews', () => {
  it('menerima 1 sampai 2 berita yang lengkap', () => {
    const one = validateDailyNews({ items: [valid] })
    expect('items' in one && one.items).toHaveLength(1)
    const two = validateDailyNews({ items: [valid, { ...valid, title: 'Kedua' }] })
    expect('items' in two && two.items).toHaveLength(2)
  })

  it('menolak lebih dari 2 atau tanpa berita', () => {
    expect('error' in validateDailyNews({ items: [] })).toBe(true)
    expect('error' in validateDailyNews({ items: [valid, valid, valid] })).toBe(true)
    expect('error' in validateDailyNews({})).toBe(true)
  })

  it('menolak link yang bukan https', () => {
    const res = validateDailyNews({ items: [{ ...valid, source_url: 'javascript:alert(1)' }] })
    expect('error' in res).toBe(true)
    const http = validateDailyNews({ items: [{ ...valid, source_url: 'http://example.com' }] })
    expect('error' in http).toBe(true)
  })

  it('menolak judul kosong', () => {
    expect('error' in validateDailyNews({ items: [{ ...valid, title: '   ' }] })).toBe(true)
  })
})

describe('buildDailyNewsRow', () => {
  it('membuat slug dengan tanggal dan mengescape HTML dari sumber', () => {
    const checked = validateDailyNews({ items: [valid] })
    if (!('items' in checked)) throw new Error('validasi gagal')
    const row = buildDailyNewsRow(checked.items[0], 0, '2026-12-21', '2026-12-20T22:00:00.000Z')
    expect(row.slug.startsWith('2026-12-21-')).toBe(true)
    expect(row.status).toBe('published')
    expect(row.category).toBe('Update')
    expect(row.content).not.toContain('<script>')
    expect(row.content).toContain('&lt;script&gt;')
    expect(row.content).toContain('rel="nofollow noopener noreferrer"')
  })
})

describe('witaDateKey', () => {
  it('menghitung tanggal WITA (UTC+8) dengan benar di sekitar tengah malam UTC', () => {
    // 2026-12-20 17:30 UTC = 2026-12-21 01:30 WITA
    expect(witaDateKey(new Date('2026-12-20T17:30:00Z'))).toBe('2026-12-21')
    // 2026-12-20 15:00 UTC = 2026-12-20 23:00 WITA
    expect(witaDateKey(new Date('2026-12-20T15:00:00Z'))).toBe('2026-12-20')
  })
})
