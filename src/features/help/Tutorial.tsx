import { useState } from 'react'
import {
  CHORD_MISTAKES,
  CHORD_SPELLINGS,
  ERROR_GUIDE,
  LESSONS,
  NOT_SUPPORTED,
} from './tutorialContent'
import './Tutorial.css'

/** The surprises, in one place. Each links to the lesson that explains it. */
const QUIRK_DIGEST = [
  { text: 'Every note needs an octave (C4). Every chord symbol needs a colon (:Cmaj7).', lesson: 'first-bars' },
  { text: 'A duration applies to one note only. Notes without one get @dur, not the previous length.', lesson: 'first-bars' },
  { text: 'A key signature does not change your notes. In D major you still write F#5.', lesson: 'keys' },
  { text: 'A @key line after the music is a key change. @time, @clef and @tempo apply to the whole piece.', lesson: 'modes-key-changes' },
  { text: ':Cmaj7 is a label that takes no time. ::Cmaj7 h is stacked notes and does.', lesson: 'voiced-chords' },
  { text: 'Parentheses around a motif slur it every time it is used.', lesson: 'motifs-sections' },
  { text: 'The left hand is always bass clef, hides chord symbols, and stacks :: chords from octave 3.', lesson: 'left-hand' },
  { text: 'No dotted notes, ties or triplets yet.', lesson: 'not-supported' },
] as const

function scrollToLesson(id: string) {
  document.getElementById(`tutorial-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function CodeExample({ source }: { source: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="tutorial-code">
      <button type="button" className="tutorial-code__copy" onClick={copy}>
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre><code>{source}</code></pre>
    </div>
  )
}

function ChordReference() {
  return (
    <div className="tutorial-chords">
      <h4>Spellings that work</h4>
      <p>The examples use C as the root. Any root works: A, Bb, F#, and so on.</p>
      <dl>
        {CHORD_SPELLINGS.map((group) => (
          <div key={group.label}>
            <dt>{group.label}</dt>
            <dd>{group.symbols.map((symbol) => <code key={symbol}>:{symbol}</code>)}</dd>
          </div>
        ))}
      </dl>
      <h4>Spellings that fail</h4>
      <ul className="tutorial-mistakes">
        {CHORD_MISTAKES.map((mistake) => (
          <li key={mistake.wrong}>
            <code className="tutorial-wrong">:{mistake.wrong}</code>
            <span aria-hidden="true">→</span>
            <code>:{mistake.right}</code>
            <small>{mistake.why}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Tutorial() {
  return (
    <div className="tutorial">
      <section className="tutorial-digest" aria-labelledby="tutorial-digest-title">
        <h3 id="tutorial-digest-title">Read this first: the things that surprise people</h3>
        <ol>
          {QUIRK_DIGEST.map((entry) => (
            <li key={entry.text}>
              <span>{entry.text}</span>
              <button type="button" onClick={() => scrollToLesson(entry.lesson)}>Details</button>
            </li>
          ))}
        </ol>
      </section>

      {LESSONS.map((lesson, index) => (
        <article key={lesson.id} id={`tutorial-${lesson.id}`} className="tutorial-lesson">
          <header>
            <span className="tutorial-lesson__number">{index + 1}</span>
            <h3>{lesson.title}</h3>
          </header>
          <p>{lesson.intro}</p>
          <CodeExample source={lesson.source} />
          {lesson.after ? <p className="tutorial-after">{lesson.after}</p> : null}
          <aside className="tutorial-quirks" aria-label={`Watch out: ${lesson.title}`}>
            <strong>Watch out</strong>
            <ul>
              {lesson.quirks.map((quirk) => <li key={quirk}>{quirk}</li>)}
            </ul>
          </aside>
          {lesson.id === 'complicated-chords' ? <ChordReference /> : null}
        </article>
      ))}

      <article id="tutorial-not-supported" className="tutorial-lesson">
        <header>
          <span className="tutorial-lesson__number">!</span>
          <h3>Not supported yet</h3>
        </header>
        <p>These produce an error today. Each has a workaround.</p>
        <ul className="tutorial-unsupported">
          {NOT_SUPPORTED.map((entry) => (
            <li key={entry.feature}>
              <strong>{entry.feature}</strong>
              <code>{entry.snippet}</code>
              <span>{entry.instead}</span>
            </li>
          ))}
        </ul>
        <p className="tutorial-after">
          Other limits: one voice per staff, no hand-picked chord voicings (use :: or write the notes), and a single
          time signature, clef and tempo per piece.
        </p>
      </article>

      <article id="tutorial-messages" className="tutorial-lesson">
        <header>
          <span className="tutorial-lesson__number">?</span>
          <h3>What the messages mean</h3>
        </header>
        <div className="tutorial-table" role="table" aria-label="Parser messages">
          <div className="tutorial-table__head" role="row">
            <span role="columnheader">Message</span>
            <span role="columnheader">What it means</span>
            <span role="columnheader">What to do</span>
          </div>
          {ERROR_GUIDE.map((entry) => (
            <div key={entry.message} className="tutorial-table__row" role="row">
              <code role="cell">{entry.message}</code>
              <span role="cell">{entry.meaning}</span>
              <span role="cell">{entry.fix}</span>
            </div>
          ))}
        </div>
      </article>
    </div>
  )
}
