import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Play,
  X,
  Download,
  Maximize2,
  ShoppingBag,
  UsersRound,
} from 'lucide-react'
import { dateLabel, gamePath, pressPath, studio, type Game } from './content'

function Player({ game, onExit, start }: { game: Game; onExit: () => void; start: number }) {
  const [index, select] = useState(start)
  const [error, setError] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  const touch = useRef(0)
  const shots = game.screenshots
  function move(step: number) {
    setError(false)
    select((index + shots.length + step) % shots.length)
  }
  useEffect(() => {
    const dialog = modal.current!
    const trigger = document.activeElement
    dialog.showModal()
    document.dispatchEvent(new Event('studio-viewer'))
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true })
      document.dispatchEvent(new Event('studio-viewer'))
    }
  }, [])
  return (
    <dialog
      ref={modal}
      aria-label={index < 0 ? 'Official trailer' : 'Screenshot gallery'}
      onCancel={onExit}
      onClick={(e) => {
        if (e.target === e.currentTarget) onExit()
      }}
      onKeyDown={(e) => {
        if (index >= 0 && e.key === 'ArrowRight') move(1)
        if (index >= 0 && e.key === 'ArrowLeft') move(-1)
      }}
    >
      <div className="viewer">
        <div className="viewer-bar">
          <span className="mono">
            {game.name} / {index < 0 ? 'Trailer' : 'Screenshots'}
          </span>
          <button className="circle" onClick={onExit} aria-label="Close viewer">
            <X />
          </button>
        </div>
        {index < 0 ? (
          error ? (
            <a className="button primary" href={game.store.url}>
              Watch on {game.store.name} <ArrowUpRight />
            </a>
          ) : (
            <video
              controls
              playsInline
              autoPlay
              poster={game.cover}
              onError={() => setError(true)}
              src={game.trailer}
            >
              {game.captions && <track src={game.captions} kind="captions" srcLang="en" label="English" />}
            </video>
          )
        ) : (
          <>
            <div
              className="frame"
              onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                const dx = touch.current - e.changedTouches[0].clientX
                if (Math.abs(dx) > 60) move(Math.sign(dx))
              }}
            >
              {error ? (
                <p>Image unavailable. Try another screenshot.</p>
              ) : (
                <img
                  key={index}
                  src={shots[index].src}
                  alt={shots[index].alt}
                  onError={() => setError(true)}
                />
              )}
            </div>
            <div className="viewer-bar">
              <button className="circle" aria-label="Previous screenshot" onClick={() => move(-1)}>
                <ArrowLeft />
              </button>
              <span aria-live="polite" className="mono">
                {index + 1} / {shots.length}
              </span>
              <button className="circle" aria-label="Next screenshot" onClick={() => move(1)}>
                <ArrowRight />
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}

function StoreLinks({ game }: { game: Game }) {
  return (
    <>
      <a className="button primary" href={game.store.url} target="_blank" rel="noreferrer">
        Buy on {game.store.name} <ArrowUpRight />
      </a>
      {game.shop && (
        <a className="button text-link" href={game.shop} target="_blank" rel="noreferrer">
          <ShoppingBag /> Official merch <ArrowUpRight />
        </a>
      )}
    </>
  )
}

function Facts({ game }: { game: Game }) {
  return (
    <dl>
      {Object.entries({
        Studio: studio.name,
        Release: dateLabel(game.release),
        Platforms: game.platforms.join(' / '),
        Genre: game.genre,
        Players: game.modes,
      }).map(([label, val]) => (
        <div key={label}>
          <dt className="mono">{label}</dt>
          <dd>{val}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Back({ href, children }: { href: string; children: string }) {
  return (
    <a className="mono back" href={href}>
      <ArrowLeft size={18} />
      {children}
    </a>
  )
}

export function Press({ game }: { game: Game }) {
  return (
    <article className="press inner">
      <Back href={gamePath(game)}>{game.name}</Back>
      <div className="kicker mono">
        <i />
        Press kit
      </div>
      <h1 className="display">{game.name}</h1>
      <div className="split">
        <div>
          <img className="press-art" src={game.cover} alt={game.name + ' key art'} />
          <p>{game.press.contents}.</p>
          <a className="button primary" download href={game.press.file}>
            Download press kit <Download />
          </a>
          <a className="button text-link" href={game.trailer} download>
            Trailer <Download />
          </a>
        </div>
        <div>
          <p className="lead">{game.summary}</p>
          <Facts game={game} />
          <p>
            For review copies, interviews and other media inquiries, contact{' '}
            <a
              className="inline"
              href={
                'mailto:' + studio.contact + '?subject=' + encodeURIComponent(game.name + ' press inquiry')
              }
            >
              {studio.contact}
            </a>
            .
          </p>
          <a className="mono back" href={game.store.url}>
            {game.store.name} store <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  )
}

export function Feature({ game, detail = false }: { game: Game; detail?: boolean }) {
  const [media, set] = useState<number | null>(null)
  const [active, pick] = useState(0)
  const shots = game.screenshots
  const Title = detail ? 'h1' : 'h2'
  return (
    <>
      <section className={'feature' + (detail ? ' detail' : '')} aria-label={game.name}>
        <img loading={detail ? 'eager' : 'lazy'} className="keyart" src={game.art} alt="" />
        <div className="fog" />
        {detail && <Back href="/#games">All games</Back>}
        <div className="feature-copy">
          <div className="status mono">
            <i />
            {game.status}
          </div>
          <Title>
            <img src={game.logo} alt={game.name} loading={detail ? 'eager' : 'lazy'} />
          </Title>
          <p>{game.summary}</p>
          <div className="mode-label mono">
            <UsersRound size={18} aria-hidden="true" />
            {game.modes}
          </div>
          <div className="actions">
            <StoreLinks game={game} />
          </div>
          <div className="game-nav">
            <button onClick={() => set(0)} className="mono">
              Screenshots <Maximize2 />
            </button>
            {detail ? (
              <a className="mono" href={pressPath(game)}>
                Press kit <ArrowRight />
              </a>
            ) : (
              <a className="mono" href={gamePath(game)}>
                Game details <ArrowRight />
              </a>
            )}
          </div>
        </div>
        <noscript>
          <a className="button outline" href={game.trailer}>
            Watch trailer
          </a>
        </noscript>
        <button className="watch mono" onClick={() => set(-1)}>
          <span>
            <Play size={26} fill="currentColor" />
          </span>
          Watch trailer
        </button>
      </section>
      {detail && (
        <article className="game-body pad">
          <div className="split">
            <div>
              <div className="kicker mono">
                <i />
                About the game
              </div>
              <h2 className="display">{game.tagline}</h2>
              {game.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div>
              <Facts game={game} />
              <a className="button outline" href={pressPath(game)}>
                View press kit <ArrowRight />
              </a>
            </div>
          </div>
          <div className="gallery">
            <div className="row">
              <h2 className="display">Screenshots</h2>
              <div>
                <button
                  className="circle"
                  aria-label="Previous image"
                  onClick={() => pick((active + shots.length - 1) % shots.length)}
                >
                  <ArrowLeft />
                </button>
                <button
                  className="circle"
                  aria-label="Next image"
                  onClick={() => pick((active + 1) % shots.length)}
                >
                  <ArrowRight />
                </button>
              </div>
            </div>
            <button
              className="featured-shot"
              onClick={() => set(active)}
              aria-label={'Enlarge image. ' + shots[active].alt}
            >
              <img loading="lazy" src={shots[active].src} alt={shots[active].alt} />
              <Maximize2 />
            </button>
            <div className="thumbs">
              {shots.map((s, i) => (
                <button key={s.thumb} aria-pressed={i === active} onClick={() => pick(i)}>
                  <img loading="lazy" src={s.thumb} alt={s.alt} />
                </button>
              ))}
            </div>
          </div>
          <div className="actions">
            <StoreLinks game={game} />
          </div>
        </article>
      )}
      {media !== null && <Player game={game} start={media} onExit={() => set(null)} />}
    </>
  )
}
