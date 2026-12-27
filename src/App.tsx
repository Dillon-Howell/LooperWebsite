import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Mail } from 'lucide-react'
import {
  studio,
  socials,
  games,
  showTeaser,
  stories,
  storyPath,
  gamePath,
  pressPath,
  dateLabel,
  type Story,
} from './content'
import { Feature, Back, Press } from './Game'
import { Header, Opening, Hero, Teaser } from './Experience'

function Metadata({
  title,
  description = studio.intro,
  image = '/media/share.jpg',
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
          ArchaldStudio is an independent game studio. We start with the moments we want players to remember.
        </p>
        <div>
          <p>
            In our first game, it was the walk back to your truck. A few yards of empty parking lot feel a lot
            longer when you think someone’s behind you.
          </p>
          <p>
            We like finding those moments in unexpected places. We’re following that curiosity across genres,
            with ambitions to bring our games to PC and consoles.
          </p>
        </div>
      </div>
    </section>
  )
}

function News() {
  const [more, expand] = useState(false)
  return (
    <section className="news pad" id="news">
      <div className="kicker mono">
        <i />
        Studio journal
      </div>
      <div className="row">
        <h2 className="display">News & updates</h2>
        {stories.length > 3 && (
          <button className="mono" aria-expanded={more} onClick={() => expand(!more)}>
            {more ? 'Show less' : 'All news'} {more ? <ArrowUp /> : <ArrowDown />}
          </button>
        )}
      </div>
      {stories.length === 0 && (
        <p>
          Follow the studio on{' '}
          <a className="inline" href={socials.Discord}>
            Discord
          </a>{' '}
          for our next announcement.
        </p>
      )}
      {stories.slice(0, more ? stories.length : 3).map((post) => (
        <a key={post.slug} className="story" href={storyPath(post)}>
          <div>
            <img loading="lazy" alt="" src={post.thumbnail ?? post.image} />
          </div>
          <div className="mono">
            <time dateTime={post.date}>{dateLabel(post.date)}</time>
            <span>{post.category}</span>
          </div>
          <h3>{post.title}</h3>
          <ArrowUpRight />
        </a>
      ))}
    </section>
  )
}

function Article({ story }: { story: Story }) {
  const game = games.find((g) => g.slug === story.game)
  return (
    <article className="article inner">
      <Back href="/#news">All news</Back>
      <div className="kicker mono">
        <i />
        {story.category} / {dateLabel(story.date)}
      </div>
      <h1 className="display">{story.title}</h1>
      <div className="prose">
        {game && (
          <a className="mono" href={gamePath(game)}>
            {game.name} <ArrowUpRight />
          </a>
        )}
        {story.trailer ? (
          <video controls playsInline preload="none" poster={story.image} src={story.trailer}>
            {game?.captions && <track src={game.captions} kind="captions" srcLang="en" label="English" />}
          </video>
        ) : (
          <img src={story.image} alt="" />
        )}
        {story.body.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {story.source && (
          <a className="button outline" href={story.source.url}>
            {story.source.label} <ArrowUpRight />
          </a>
        )}
      </div>
    </article>
  )
}

function Community() {
  return (
    <section className="community pad" id="community">
      <img className="ocean" loading="lazy" src="/media/tide.webp" alt="" />
      <div className="kicker mono">
        <i />
        Community
      </div>
      <h2 className="display">
        Join the pack<span className="period">.</span>
      </h2>
      <p>Meet other players, find a co-op crew and share your clips with the studio.</p>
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

function Footer() {
  return (
    <footer className="pad" id="contact">
      <div className="footer-main">
        <div>
          <div className="kicker mono">
            <i />
            Contact & press
          </div>
          <h2 className="display">Get in touch</h2>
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
        <div className="topics">
          {studio.topics.map((topic) => (
            <a key={topic} href={'mailto:' + studio.contact + '?subject=' + encodeURIComponent(topic)}>
              {topic}
              <ArrowUpRight />
            </a>
          ))}
        </div>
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
      <Footer />
    </div>
  )
}
