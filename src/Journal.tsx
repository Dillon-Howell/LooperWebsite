import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, RefreshCw } from 'lucide-react'
import { Back } from './Game'
import {
  authored,
  dateLabel,
  gamePath,
  games,
  newestFirst,
  socials,
  steamArchive,
  steamShots,
  stories,
  storyPath,
  type Story,
} from './content'
import { steamApps, steamURL, type SteamResult, type SteamUpdate } from '../shared/steam'

type Feed = { posts: Story[]; state: 'loading' | 'ready' | 'offline' }

function steamPost(entry: SteamUpdate): Story | null {
  const game = games.find((g) => g.slug === entry.game)
  if (
    !game ||
    !steamApps[entry.game] ||
    !/^\d{1,22}$/.test(entry.gid) ||
    !Number.isFinite(Date.parse(entry.date))
  )
    return null
  const archived = steamArchive.find((post) => post.steamId === entry.gid && post.game === entry.game)
  // Use official game media, with hand-picked shots for the archived stories.
  const image = steamShots[entry.gid]
  const prefix = game.name + ' | '
  return {
    slug: archived?.slug ?? 'steam',
    steamId: entry.gid,
    game: entry.game,
    date: entry.date,
    title: entry.title.startsWith(prefix) ? entry.title.slice(prefix.length) : entry.title,
    category: entry.patch ? 'Patch notes' : (archived?.category ?? 'Announcement'),
    body: entry.body.length ? entry.body : (archived?.body ?? []),
    image: archived?.image ?? image?.src ?? game.cover,
    thumbnail: archived?.thumbnail ?? image?.thumb,
    trailer: archived?.trailer,
    source: { label: 'Original post on Steam', url: steamURL(entry.game, entry.gid) },
  }
}

function merge({ items, unavailable }: SteamResult) {
  const imported = items.map(steamPost).filter((item): item is Story => !!item)
  const fallback = steamArchive.filter(
    (p) => !imported.some((i) => i.steamId === p.steamId && p.game === i.game),
  )
  return {
    posts: [...authored, ...imported, ...fallback].sort(newestFirst),
    state: unavailable.length ? 'offline' : 'ready',
  } as const
}

function useFeed(enabled = true) {
  const [feed, setFeed] = useState<Feed>({ posts: stories, state: 'loading' })
  const [version, retry] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let disposed = false,
      busy = false,
      refreshed = 0
    let request: AbortController
    const refresh = async () => {
      if (busy || document.hidden || Date.now() - refreshed < 300000) return
      busy = true
      request = new AbortController()
      const timeout = setTimeout(() => request.abort(), 10000)
      try {
        const res = await fetch('/api/steam-news', { signal: request.signal })
        if (!res.ok) throw Error('News unavailable')
        const result = merge((await res.json()) as SteamResult)
        if (!disposed) setFeed(result)
      } catch {
        if (!disposed) setFeed((previous) => ({ ...previous, state: 'offline' }))
      } finally {
        refreshed = Date.now()
        busy = false
        clearTimeout(timeout)
      }
    }
    void refresh()
    const timer = setInterval(refresh, 60000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      disposed = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
      request?.abort()
    }
  }, [enabled, version])
  return {
    ...feed,
    reload: () => {
      setFeed({ ...feed, state: 'loading' })
      retry((v) => v + 1)
    },
  }
}

const filters = [
  { key: 'all', name: 'All news' },
  { key: 'studio', name: 'Studio' },
  ...games.map((g) => ({ key: g.slug, name: g.name })),
]
export function News() {
  const [filter, setFilter] = useState('all')
  const [more, expand] = useState(false)
  const { posts, state, reload } = useFeed()
  const filtered = posts.filter((p) => filter === 'all' || (p.game ?? 'studio') === filter)
  const shown = filtered.slice(0, more ? undefined : 3)
  const hasSteam = filter !== 'studio' && Object.keys(steamApps).length > 0
  return (
    <section className="news pad" id="news" aria-labelledby="journal-title">
      <div className="kicker mono">
        <i />
        Studio journal
      </div>
      <div className="row">
        <h2 className="display" id="journal-title">
          News & updates
        </h2>
        {filtered.length > 3 && (
          <button
            type="button"
            className="mono expand-news"
            aria-expanded={more}
            aria-controls="stories"
            onClick={() => expand(!more)}
          >
            {more ? 'Show less' : 'View all'} {more ? <ArrowUp /> : <ArrowDown />}
          </button>
        )}
      </div>
      <div className="journal-tools">
        <div className="news-filters mono" role="group" aria-label="Filter news">
          {filters.map(({ key, name }) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key)
                expand(false)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        {hasSteam && state !== 'offline' && (
          <div className="feed-source mono" role="status">
            <i />
            {state === 'loading' ? 'Checking Steam' : 'Steam updates'}
          </div>
        )}
      </div>
      {hasSteam && state === 'offline' && (
        <div className="offline">
          <p role="status">Steam updates are temporarily unavailable. Showing saved news.</p>
          <button className="mono" onClick={reload}>
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      )}
      <div id="stories">
        <span className="sr" role="status">
          {filtered.length} {filtered.length === 1 ? 'story' : 'stories'}
        </span>
        {shown.map((post) => {
          const game = games.find((g) => g.slug === post.game)
          return (
            <a className="story" href={storyPath(post)} key={storyPath(post)}>
              <div>
                <img loading="lazy" alt="" width="400" height="225" src={post.thumbnail ?? post.image} />
              </div>
              <div className="mono">
                <time dateTime={post.date}>{dateLabel(post.date)}</time>
                <span>{post.category}</span>
              </div>
              <div className="story-heading">
                <div className="mono">
                  {game?.name ?? 'ArchaldStudio'}
                  {post.steamId ? ' / Steam' : ''}
                </div>
                <h3>{post.title}</h3>
              </div>
              <ArrowUpRight aria-hidden="true" />
            </a>
          )
        })}
        {!shown.length && (
          <div className="journal-empty">
            <p>
              {state === 'loading' && hasSteam
                ? 'Checking for announcements…'
                : 'No ' + (filter === 'studio' ? 'studio ' : '') + 'announcements yet.'}
            </p>
            <a href={socials.Discord} className="mono">
              Follow us on Discord <ArrowUpRight size={17} />
            </a>
          </div>
        )}
      </div>
      {more && (
        <a href="#news" className="mono back-news">
          Back to filters <ArrowUp size={16} />
        </a>
      )}
    </section>
  )
}

export function Article({ story }: { story?: Story }) {
  const { posts, state, reload } = useFeed(!story || !!story.steamId)
  // Hydration starts with the pre-rendered article. New posts work without a deploy.
  const [params] = useState(() =>
    typeof location === 'undefined' ? null : new URLSearchParams(location.search),
  )
  const slug = story?.game ?? params?.get('game')
  const id = story?.steamId ?? params?.get('id')
  const current = posts.find((p) => id && p.steamId === id && p.game === slug) ?? story
  const game = games.find((g) => g.slug === slug)
  const pending = state === 'loading'
  if (!current)
    return (
      <article className="article inner missing">
        <Back href="/#news">All news</Back>
        <div role="status">
          <h1 className="display pending-title">{pending ? 'Loading update…' : 'Update unavailable'}</h1>
        </div>
        {!pending && (
          <>
            <p>This announcement couldn’t be loaded from Steam.</p>
            <div className="actions">
              <button className="button primary" onClick={reload}>
                Retry <RefreshCw />
              </button>
              {game && steamApps[game.slug] && id && /^\d{1,22}$/.test(id) && (
                <a className="button outline" href={steamURL(game.slug, id)}>
                  View on Steam <ArrowUpRight />
                </a>
              )}
            </div>
          </>
        )}
        <noscript>
          Read the latest updates directly on Steam.
          {games
            .filter((g) => steamApps[g.slug])
            .map((g) => (
              <a key={g.slug} className="button outline" href={g.store.url}>
                {g.name}
              </a>
            ))}
        </noscript>
      </article>
    )
  return (
    <article className="article inner">
      {!story && <title>{current.title + ' — ArchaldStudio'}</title>}
      <Back href="/#news">All news</Back>
      <div className="kicker mono">
        <i />
        {current.category} / {dateLabel(current.date)}
      </div>
      <h1 className="display">{current.title}</h1>
      <div className="prose">
        <div className="byline">
          {game && (
            <a className="mono" href={gamePath(game)}>
              {game.name} <ArrowUpRight size={18} />
            </a>
          )}
          {current.steamId && (
            <a className="mono" href={current.source?.url}>
              Steam <ArrowUpRight size={18} />
            </a>
          )}
        </div>
        {current.trailer ? (
          <video controls playsInline preload="none" poster={current.image} src={current.trailer}>
            {game?.captions && <track src={game.captions} kind="captions" srcLang="en" label="English" />}
          </video>
        ) : (
          <img src={current.image} alt="" />
        )}
        {current.body.map((p, index) => (
          <p key={index}>{p}</p>
        ))}
        {current.source && (
          <a className="button outline" href={current.source.url}>
            {current.source.label} <ArrowUpRight />
          </a>
        )}
      </div>
    </article>
  )
}
