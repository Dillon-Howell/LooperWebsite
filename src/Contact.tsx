import { useState } from 'react'
import { ArrowUpRight, Check, ChevronDown, Copy } from 'lucide-react'
import { studio, games } from './content'

type Draft = { template: string; note: string }

export function Contact({ game, press }: { game?: string; press: boolean }) {
  const [topic, choose] = useState(press ? 2 : 0)
  const [subjectGame, setGame] = useState(game ?? '')
  const [drafts, save] = useState<Record<string, Draft>>({})
  const [copied, status] = useState<'idle' | 'copied' | 'manual'>('idle')
  const choice = studio.topics[topic]
  const key = topic + '-' + subjectGame
  const subject = choice.name + ' — ' + (games.find((g) => g.slug === subjectGame)?.name ?? studio.name)
  const draft = drafts[key] ?? {
    template: [
      'Hi ' + studio.name + ',',
      choice.greeting,
      '',
      ...choice.prompts.map((prompt) => prompt + ' — '),
    ].join('\n'),
    note: '',
  }
  const body = [draft.template, draft.note]
    .map((part) => part.trim())
    .filter(Boolean)
    .join('\n\n')
  const mail =
    'mailto:' +
    studio.contact +
    '?subject=' +
    encodeURIComponent(subject) +
    '&body=' +
    encodeURIComponent(body.replace(/\n/g, '\r\n'))
  function change(edit: Partial<Draft>) {
    status('idle')
    save({ ...drafts, [key]: { ...draft, ...edit } })
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(body)
      status('copied')
    } catch {
      status('manual')
    }
  }
  return (
    <form className="composer" aria-label="Email draft" onSubmit={(e) => e.preventDefault()}>
      <div className="composer-options">
        <label>
          <span className="mono">Topic</span>
          <select
            value={topic}
            onChange={(e) => {
              choose(Number(e.target.value))
              status('idle')
            }}
          >
            {studio.topics.map(({ name }, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </label>
        <label>
          <span className="mono">Regarding</span>
          <select
            value={subjectGame}
            onChange={(e) => {
              setGame(e.target.value)
              status('idle')
            }}
          >
            <option value="">{studio.name}</option>
            {games.map((g) => (
              <option key={g.slug} value={g.slug}>
                {g.name}
              </option>
            ))}
          </select>
          <ChevronDown size={17} aria-hidden="true" />
        </label>
      </div>
      <label>
        <span className="mono">Email template</span>
        <textarea
          rows={6}
          spellCheck
          value={draft.template}
          onChange={(e) => change({ template: e.target.value })}
        />
      </label>
      <label>
        <span className="mono">
          Personal message <small>Optional</small>
        </span>
        <textarea
          rows={3}
          spellCheck
          placeholder="Anything else you’d like to tell us?"
          value={draft.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </label>
      <div className="actions">
        <a className="button primary" href={mail}>
          Open email draft <ArrowUpRight />
        </a>
        <button className="button text-link" type="button" onClick={copy}>
          {copied === 'copied' ? (
            <>
              Copied <Check />
            </>
          ) : (
            <>
              Copy text <Copy />
            </>
          )}
        </button>
      </div>
      <div role="status">
        {copied === 'manual' ? (
          <label className="manual-copy">
            Select and copy your message below.
            <textarea rows={6} readOnly onFocus={(e) => e.target.select()} value={body} />
          </label>
        ) : copied === 'copied' ? (
          <span className="sr">Message copied to the clipboard.</span>
        ) : null}
        {mail.length > 1900 && (
          <p>Some email apps shorten long drafts. Copy your message before opening it.</p>
        )}
      </div>
    </form>
  )
}
