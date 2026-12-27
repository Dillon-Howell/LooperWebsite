import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUp, ArrowUpRight, Mail } from 'lucide-react'
import { studio, socials, games, showTeaser, stories, storyPath, gamePath, pressPath } from './content'
import { Feature, Press } from './Game'
import { News, Article } from './Journal'
import { Contact } from './Contact'
import { Header, Opening, Hero, Teaser } from './Experience'

function Metadata({
  title,
  description = studio.intro,
  image = '/media/studio-preview.jpg',
  path,
  article = false,
}: {
  title: string
  description?: string
  image?: string
  path: string
  article?: boolean
}) {
  const url = studio.origin + path
  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={url} />
      <meta property="og:title" content={title} />
      <meta property="og:site_name" content={studio.name} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={studio.origin + image} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content={studio.origin + image} />
    </>
  )
}

function Studio() {
  return (
    <section className="studio pad" id="studio">
      <div className="kicker mono">
        <i />
        About the studio
      </div>
      <h2 className="display">
        Independent by design.
        <br />
        Different by nature.
      </h2>
      <div className="studio-body">
        <img loading="lazy" alt={studio.name} width="1169" height="983" src={studio.logo} />
        <p className="lead">
          The scariest part of a drive can be the silence. Especially when three friends in the cab all stop
          talking at once.
        </p>
        <div>
          <p>
            We’re ArchaldStudio. Right now we make single-player and multiplayer horror. In Scary Trucker, our
            first game, we wanted a short walk across a parking lot to feel longer than the entire drive.
          </p>
          <p>
            We start with a feeling and build a world around it. That curiosity takes us beyond horror, too.
            We want to make games across genres for PC and consoles.
          </p>
        </div>
      </div>
    </section>
  )
}

function Community() {
  return (
    <section className="community pad" id="community">
      <img className="guilloche" src="/media/guilloche.svg" alt="" loading="lazy" />
      <div className="kicker mono">
        <i />
        Community
      </div>
      <h2 className="display">
        Join the pack<span className="period">.</span>
      </h2>
      <p>Find a co-op crew, share your closest calls and talk directly to the studio on Discord.</p>
      <a className="button primary" href={socials.Discord} target="_blank" rel="noreferrer">
        Join our Discord <ArrowUpRight />
      </a>
      <div className="socials">
        {Object.entries(socials).map(
          ([name, link]) =>
            link &&
            name !== 'Discord' && (
              <a key={name} target="_blank" rel="noreferrer" href={link}>
                {name} <ArrowUpRight size={18} />
              </a>
            ),
        )}
      </div>
    </section>
  )
}

function Footer({ path }: { path: string }) {
  const game = games.find((g) => [gamePath(g), pressPath(g)].includes(path))
  return (
    <footer className="pad" id="contact">
      <div className="footer-main">
        <div>
          <div className="kicker mono">
            <i />
            Contact & press
          </div>
          <h2 className="display">Get in touch</h2>
          <p className="contact-intro">
            Choose a topic and fill in the template. Add a personal note, then review the draft in your email
            app.
          </p>
          <a className="mail" href={'mailto:' + studio.contact}>
            <Mail />
            {studio.contact}
          </a>
          <h3 className="mono">Press kits</h3>
          {games.map((g) => (
            <a key={g.slug} className="button outline" href={pressPath(g)}>
              {g.name}
              <ArrowRight />
            </a>
          ))}
        </div>
        <Contact game={game?.slug} press={!!game && path === pressPath(game)} />
      </div>
      <div className="footer-line mono">
        <a href="/#top">
          <img alt="ArchaldStudio" width="58" height="49" src={studio.logo} />
        </a>
        <span>
          © {new Date().getUTCFullYear()} {studio.name}
        </span>
        <a href="#top">
          Back to top <ArrowUp />
        </a>
      </div>
    </footer>
  )
}

function Home() {
  const [still, set] = useState(false)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => set(document.documentElement.classList.contains('still'))
    const onChange = () => {
      if (reduced.matches) document.documentElement.classList.add('still')
      sync()
    }
    const timer = requestAnimationFrame(onChange)
    reduced.addEventListener('change', onChange)
    return () => {
      cancelAnimationFrame(timer)
      reduced.removeEventListener('change', onChange)
    }
  }, [])
  function toggle() {
    document.documentElement.classList.toggle('still', !still)
    set(!still)
    try {
      if (still) localStorage.removeItem('archald-still')
      else localStorage.setItem('archald-still', '1')
    } catch {
      /* Motion setting lasts for this page */
    }
  }
  return (
    <>
      <Metadata
        path="/"
        title={studio.name + ' — Independent Game Studio'}
        description={studio.intro + ' Explore Scary Trucker, studio news, games and press kits.'}
      />
      <Hero still={still} toggle={toggle} />
      <section id="games" aria-label="Our games">
        <div className="section-bar mono">
          <div className="kicker">
            <i />
            Our games
          </div>
          <span>ArchaldStudio</span>
        </div>
        {games.map((game) => (
          <Feature key={game.slug} game={game} />
        ))}
        {showTeaser && <Teaser still={still} />}
      </section>
      <Studio />
      <News />
      <Community />
    </>
  )
}

function Page({ path }: { path: string }) {
  if (path === '/') return <Home />
  const game = games.find((g) => [gamePath(g), pressPath(g)].includes(path))
  if (game) {
    const press = path === pressPath(game)
    return (
      <>
        <Metadata
          path={path}
          title={game.name + (press ? ' Press Kit' : '') + ' — ' + studio.name}
          image={game.cover}
          description={press ? game.press.contents : game.summary}
        />
        {press ? <Press game={game} /> : <Feature game={game} detail />}
      </>
    )
  }
  if (path === '/news/steam')
    return (
      <>
        <meta name="robots" content="noindex,follow" />
        <Article />
      </>
    )
  const story = stories.find((s) => storyPath(s) === path)
  if (story)
    return (
      <>
        <Metadata
          article
          path={path}
          title={story.title + ' — ' + studio.name}
          image={story.image}
          description={story.body[0]}
        />
        <Article story={story} />
      </>
    )
  return (
    <article className="inner missing">
      <title>Page not found — ArchaldStudio</title>
      <meta name="robots" content="noindex" />
      <div className="kicker mono">
        <i />
        Error 404
      </div>
      <h1 className="display">Off the map.</h1>
      <p>This page doesn’t exist.</p>
      <a href="/" className="button primary">
        Return home <ArrowRight />
      </a>
    </article>
  )
}

export function App({ path }: { path: string }) {
  const route = path.replace(/\/$/, '').replace(/\.html$/, '') || '/'
  useEffect(() => {
    // Vite's development shell is empty when the browser first resolves a fragment.
    // Pre-rendered pages retain native anchor navigation and history restoration.
    if (!import.meta.env.DEV || !location.hash || window.scrollY) return
    const hash = location.hash
    let cancelled = false
    const frame = requestAnimationFrame(() => {
      void document.fonts.ready.then(() => {
        if (cancelled || location.hash !== hash || window.scrollY) return
        document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'instant' })
      })
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [])
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        e.target.classList.toggle('in-view', e.isIntersecting)
        if (e.isIntersecting) e.target.classList.add('revealed')
      }),
    )
    document.querySelectorAll('.feature,.studio,.news,.community').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
  return (
    <div id="top">
      {route === '/' && <Opening />}
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <Page path={route} />
      </main>
      <Footer path={route} />
    </div>
  )
}
