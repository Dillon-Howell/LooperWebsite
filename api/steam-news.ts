import type { IncomingMessage, ServerResponse } from 'node:http'
import { steamApps, type SteamUpdate, type SteamResult } from '../shared/steam.js'

const feed = 'steam_community_announcements'
const ttl = 5 * 60 * 1000
const saved = new Map<string, { at: number; items: SteamUpdate[] }>()
const loading = new Map<string, Promise<SteamUpdate[]>>()

// Never render HTML, attribute values, off-site image URLs or iframes from the feed.
export function paragraphs(source: string): string[] {
  return source
    .slice(0, 64000)
    .replace(/\[(img|previewyoutube|previewvideo|video|youtube|spoiler)(?:=[^\]]*)?\][\s\S]*?\[\/\1\]/gi, '')
    .replace(/<br\s*\/?>|\[\/?(?:h[123]|list|olist|p|hr)\]/gi, '\n\n')
    .replace(/\[\*\]/g, '\n\n• ')
    .replace(
      /\[\/?(?:b|i|u|strike|code|url|quote|table|tr|th|td|noparse|expand|previewyoutube|img)(?:=[^\]]*)?\]/gi,
      '',
    )
    .replace(/<[^>]*>/g, '')
    .replace(
      /&(?:quot|#39|lt|gt|amp|nbsp);/g,
      (entity) =>
        ({
          '&quot;': '"',
          '&#39;': "'",
          '&lt;': '<',
          '&gt;': '>',
          '&amp;': '&',
          '&nbsp;': ' ',
        })[entity] ?? entity,
    )
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
}

interface RawItem {
  appid?: number
  gid?: string
  feedname?: string
  title?: string
  date?: number
  contents?: string
  tags?: string[]
}
async function readGame(game: string, appId: number) {
  const url = new URL('https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/')
  url.search = new URLSearchParams({
    appid: String(appId),
    count: '50',
    feeds: feed,
    format: 'json',
  }).toString()
  const response = await fetch(url, { signal: AbortSignal.timeout(6500), redirect: 'error' })
  if (!response.ok) throw Error('Steam unavailable')
  const data = (await response.json()) as { appnews?: { appid: number; newsitems: RawItem[] } }
  if (data.appnews?.appid !== appId || !Array.isArray(data.appnews.newsitems))
    throw Error('Unexpected Steam response')
  const found = new Map<string, SteamUpdate>()
  for (const entry of data.appnews.newsitems.slice(0, 50)) {
    if (!entry || entry.appid !== appId || entry.feedname !== feed) continue
    const { gid, title, date, contents, tags } = entry
    // Announcement IDs can exceed Number.MAX_SAFE_INTEGER.
    if (
      typeof gid !== 'string' ||
      !/^\d{1,22}$/.test(gid) ||
      typeof title !== 'string' ||
      !title.trim() ||
      typeof date !== 'number' ||
      date <= 0 ||
      date > 253402300799
    )
      continue
    found.set(gid, {
      gid,
      game,
      title: title.trim().slice(0, 300),
      date: new Date(date * 1000).toISOString(),
      patch: Array.isArray(tags) && tags.includes('patchnotes'),
      body: typeof contents === 'string' ? paragraphs(contents) : [],
    })
  }
  const items = [...found.values()]
  if (!items.length && data.appnews.newsitems.length) throw Error('No usable items')
  saved.set(game, { at: Date.now(), items })
  return items
}

async function news(game: string, appId: number) {
  const cache = saved.get(game)
  if (cache && Date.now() - cache.at < ttl) return cache.items
  if (!loading.has(game))
    loading.set(
      game,
      readGame(game, appId).finally(() => loading.delete(game)),
    )
  return loading.get(game)!
}

export async function getSteamNews(): Promise<SteamResult> {
  const result: SteamResult = { items: [], unavailable: [] }
  await Promise.all(
    Object.entries(steamApps).map(async ([game, appId]) => {
      try {
        result.items.push(...(await news(game, appId)))
      } catch {
        result.unavailable.push(game)
        result.items.push(...(saved.get(game)?.items ?? []))
      }
    }),
  )
  result.items.sort((a, b) => b.date.localeCompare(a.date))
  return result
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    res.statusCode = 405
    res.end(JSON.stringify({ error: 'Read only' }))
    return
  }
  const result = await getSteamNews()
  if (result.unavailable.length) {
    res.setHeader('Cache-Control', 'no-store')
    if (!result.items.length) res.statusCode = 503
  } else {
    res.setHeader('Cache-Control', 'public, max-age=60')
    res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600')
  }
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(result))
}
