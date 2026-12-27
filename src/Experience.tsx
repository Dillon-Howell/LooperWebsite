import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Menu, Pause, PawPrint, Play, X } from 'lucide-react'
import { studio, worlds } from './content'

function stopIntro() {
  document.documentElement.classList.remove('opening')
}

export function Opening() {
  useEffect(() => {
    try {
      localStorage.setItem('archald-seen', '1')
    } catch {
      /* Private browsing */
    }
    const skip = (e: KeyboardEvent) => {
      if (['Escape', 'Enter', ' ', 'Tab'].includes(e.key)) stopIntro()
    }
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', stopIntro)
    window.addEventListener('touchmove', stopIntro)
    return () => {
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', stopIntro)
      window.removeEventListener('touchmove', stopIntro)
    }
  }, [])
  return (
    <button
      className="intro"
      onClick={stopIntro}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) stopIntro()
      }}
    >
      <span className="intro-mark">
        <img src={studio.logo} alt={studio.name} />
      </span>
      <span className="mono">
        Skip intro <ArrowRight size={16} />
      </span>
    </button>
  )
}

function Sound() {
  const [enabled, setEnabled] = useState(false)
  const [failed, setFailed] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  useEffect(() => {
    const quiet = () => {
      if (document.hidden || [...document.querySelectorAll('video')].some((v) => !v.paused))
        void audio.current?.suspend()
      else void audio.current?.resume()
    }
    const observer = new MutationObserver(quiet)
    observer.observe(document.body, { childList: true, subtree: true })
    document.addEventListener('play', quiet, true)
    document.addEventListener('pause', quiet, true)
    document.addEventListener('visibilitychange', quiet)
    return () => {
      observer.disconnect()
      document.removeEventListener('play', quiet, true)
      document.removeEventListener('pause', quiet, true)
      document.removeEventListener('visibilitychange', quiet)
      void audio.current?.close()
    }
  }, [])
  function toggle() {
    if (audio.current) {
      void audio.current.close()
      audio.current = null
      setEnabled(false)
      return
    }
    try {
      // Filtered air with slowly changing gusts. No requests or audio before opt-in.
      const ctx = new AudioContext()
      audio.current = ctx
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 8, ctx.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const wind = ctx.createBufferSource()
      wind.buffer = buffer
      wind.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 330
      const gust = ctx.createOscillator(),
        depth = ctx.createGain(),
        gain = ctx.createGain()
      gust.frequency.value = 0.083
      depth.gain.value = 145
      gust.connect(depth).connect(filter.frequency)
      wind.connect(filter).connect(gain).connect(ctx.destination)
      gain.gain.value = 0
      gain.gain.linearRampToValueAtTime(0.23, ctx.currentTime + 1.4)
      wind.start()
      gust.start()
      void ctx.resume()
      setEnabled(true)
    } catch {
      setFailed(true)
    }
  }
  const label = failed ? 'No audio' : enabled ? 'Sound on' : 'Sound off'
  return (
    <button
      className="sound mono"
      aria-label={label + ' · Toggle ambient wind'}
      aria-pressed={enabled}
      onClick={toggle}
      disabled={failed}
      title={failed ? 'Audio unavailable' : 'Toggle ambient wind'}
    >
      <span className="wave" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>{label}</span>
    </button>
  )
}

const nav = ['Games', 'Studio', 'News', 'Community']
export function Header() {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const header = document.querySelector('header')!
    const change = () => header.classList.toggle('solid', scrollY > 38)
    change()
    window.addEventListener('scroll', change, { passive: true })
    return () => window.removeEventListener('scroll', change)
  }, [])
  return (
    <header
      className={open ? 'expanded' : ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setOpen(false)
          button.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <a className="brand" href="/#top" onClick={() => setOpen(false)} aria-label="ArchaldStudio home">
        <img src={studio.logo} alt="" width="49" height="41" />
        <span>
          Archald<span>Studio</span>
        </span>
      </a>
      <button
        className="hamburger"
        aria-label={open ? 'Close navigation' : 'Open navigation'}
        aria-expanded={open}
        aria-controls="navigation"
        ref={button}
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav id="navigation" aria-label="Main">
        {nav.map((n) => (
          <a key={n} href={'/#' + n.toLowerCase()} onClick={() => setOpen(false)}>
            {n}
          </a>
        ))}
        <a className="mobile-contact" href="/#contact" onClick={() => setOpen(false)}>
          Contact <ArrowUpRight />
        </a>
      </nav>
      <div className="utilities">
        <Sound />
        <a className="contact-link" href="/#contact">
          Contact <ArrowUpRight size={17} />
        </a>
      </div>
    </header>
  )
}

export function Field({ sculpture = false, still }: { sculpture?: boolean; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const node = canvas.current!
    if (still) return
    let disposed = false
    let cleanup: (() => void) | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        void import('./graphics')
          .then(({ install }) => {
            if (!disposed) cleanup = install(node, sculpture)
          })
          .catch(() => (node.hidden = true))
      },
      { rootMargin: '200px' },
    )
    observer.observe(node)
    return () => {
      disposed = true
      observer.disconnect()
      cleanup?.()
    }
  }, [sculpture, still])
  return <canvas ref={canvas} aria-hidden="true" className="field" />
}

function Companion() {
  const [pats, pet] = useState(0)
  useEffect(() => {
    if (!pats) return
    const timer = setTimeout(() => pet(0), 2100)
    return () => clearTimeout(timer)
  }, [pats])
  return (
    <button className="companion" aria-label="Pet the dog" onClick={() => pet((count) => count + 1)}>
      <span className="sr" aria-live="polite">
        {pats > 0 ? 'Three paw prints appear.' : ''}
      </span>
      {pats > 0 && (
        <span aria-hidden="true" className="prints" key={pats}>
          <PawPrint />
          <PawPrint />
          <PawPrint />
        </span>
      )}
    </button>
  )
}

export function Hero({ still, toggle }: { still: boolean; toggle: () => void }) {
  const [index, set] = useState(0)
  const [visited, visit] = useState([0])
  const [pending, wait] = useState<number | null>(null)
  const [error, fail] = useState(false)
  const requested = useRef(0)
  function move(step: number) {
    const next = (requested.current + step + worlds.length) % worlds.length
    requested.current = next
    fail(false)
    if (visited.includes(next)) {
      set(next)
      wait(null)
      return
    }
    wait(next)
    const img = new Image()
    img.src = '/media/' + worlds[next].id + (matchMedia('(max-width:680px)').matches ? '-sm' : '') + '.webp'
    img
      .decode()
      .then(() => {
        if (requested.current !== next) return
        visit((old) => (old.includes(next) ? old : [...old, next]))
        set(next)
        wait(null)
      })
      .catch(() => {
        if (requested.current === next) {
          wait(null)
          fail(true)
        }
      })
  }
  return (
    <section className="hero" aria-label="Studio worlds" data-world={index}>
      <div className="landscape" aria-hidden="true">
        {worlds.map(
          ({ id }, i) =>
            visited.includes(i) && (
              <picture key={id} className={index === i ? 'show' : ''}>
                <source media="(max-width: 680px)" srcSet={'/media/' + id + '-sm.webp'} />
                <img
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  alt=""
                  src={'/media/' + id + '.webp'}
                  onError={() => fail(true)}
                />
              </picture>
            ),
        )}
      </div>
      <Field still={still} />
      <Companion />
      <div className="hero-copy">
        <div className="kicker mono">
          <i />
          {studio.motto}
        </div>
        <h1 className="display">
          <span>We build</span> <span>worlds you</span>{' '}
          <span>
            won’t forget<span className="period">.</span>
          </span>
        </h1>
        <p>{studio.intro}</p>
        <div className="actions">
          <a href="#games" className="button primary">
            Explore our games <ArrowDown />
          </a>
          <a href="#studio" className="button text-link">
            About the studio <ArrowUpRight />
          </a>
        </div>
      </div>
      <div className="hero-foot">
        <a href="#games" className="mono scroll-cue">
          <span />
          Scroll to explore
        </a>
        <div className="world-switch">
          <button
            className="motion"
            onClick={toggle}
            aria-label={still ? 'Play motion' : 'Pause motion'}
            title={still ? 'Play motion' : 'Pause motion'}
          >
            {still ? <Play size={15} /> : <Pause size={15} />}
          </button>
          <div className="counter mono" aria-live="polite">
            <span className={error ? 'art-error' : 'sr'}>
              {error ? 'Artwork unavailable' : worlds[index].description}
            </span>
            0{index + 1}
            <span className={pending !== null ? 'meter waiting' : 'meter'}>
              <i style={{ transform: 'translateX(' + index * 100 + '%)' }} />
            </span>
            <span>0{worlds.length}</span>
          </div>
          <button className="circle" onClick={() => move(-1)} aria-label="Previous world">
            <ArrowLeft />
          </button>
          <button className="circle" onClick={() => move(1)} aria-label="Next world">
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  )
}

export function Teaser({ still }: { still: boolean }) {
  return (
    <section className="teaser" aria-labelledby="mystery">
      <img className="eclipse" alt="" src="/media/form.webp" loading="lazy" />
      <Field sculpture still={still} />
      <div className="teaser-copy">
        <div className="mono">
          <i />
          In development
        </div>
        <h2 id="mystery" className="display">
          Something new
          <br />
          is coming.
        </h2>
        <p>Our next experience is currently in development.</p>
      </div>
    </section>
  )
}
