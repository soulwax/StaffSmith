import { useState } from 'react'
import { SectionCard } from '../../components/SectionCard'
import {
  CHORD_SYNTAX_EXAMPLES,
  DYNAMIC_TOKENS,
  EXPRESSION_TOKENS,
  HAIRPIN_TOKENS,
  NOTE_SYNTAX_EXAMPLES,
} from '../../music/parser/syntaxGuide'
import { Tutorial } from './Tutorial'
import './SyntaxHelp.css'

const STAFFSCRIPT_FEATURES = [
  {
    title: 'Plain text source',
    copy: 'Readable .staff notation that stays easy to edit, diff, paste, and generate.',
    example: 'mp [airy flute] D5 q, F5 q, A5 h',
  },
  {
    title: 'Composition structure',
    copy: 'Headers, sections, motifs, repeats, dynamics, and expression text live in the same script.',
    example: 'section theme { use call ; repeat 2 { D5 q } }',
  },
  {
    title: 'Engraving pipeline',
    copy: 'StaffScript normalizes into the Score model, then exports canonical MusicXML for rendering and print.',
    example: 'StaffScript -> Score -> MusicXML',
  },
] as const

const COMPOSER_STEPS = [
  'Start with a header',
  'Sketch a section',
  'Save recurring ideas as motifs',
  'Repeat or reuse phrases',
  'Render and print the engraved score',
] as const

const STAFFSCRIPT_STARTER = `@version=0.1
@title="Take Five - 1st Flute"
@instrument=flute
@clef=treble
@tempo=120
@time=4/4
@key=Dm
@dur=q

mp [airy flute]
@motif call = ( D5 q, F5 q, A5 h )
section intro { use call ; < G5 q, A5 q, B5 q, A5 q }`

type HelpTab = 'tutorial' | 'reference'

const HELP_TABS: Array<{ id: HelpTab, label: string }> = [
  { id: 'tutorial', label: 'Tutorial' },
  { id: 'reference', label: 'Reference' },
]

export function SyntaxHelp() {
  const [tab, setTab] = useState<HelpTab>('tutorial')

  return (
    <SectionCard title="StaffScript Syntax">
      <div className="help-tabs" role="tablist" aria-label="Help sections">
        {HELP_TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            id={`help-tab-${entry.id}`}
            aria-selected={tab === entry.id}
            aria-controls="help-panel"
            className={tab === entry.id ? 'help-tabs__tab is-active' : 'help-tabs__tab'}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </div>
      <div id="help-panel" role="tabpanel" aria-labelledby={`help-tab-${tab}`}>
        {tab === 'tutorial' ? <Tutorial /> : <SyntaxReference />}
      </div>
    </SectionCard>
  )
}

function SyntaxReference() {
  return (
    <>
      <div className="syntax-hero">
        <div>
          <p className="syntax-eyebrow">StaffScript .staff</p>
          <h3>Write music like text. Engrave it like a score.</h3>
          <p>
            StaffScript is StaffSmith's compact music language for turning rough musical ideas
            and lead-sheet sketches into clean browser-rendered notation.
          </p>
        </div>
        <div className="syntax-hero__chips" aria-label="StaffScript strengths">
          <span>Local-first</span>
          <span>Typed Score model</span>
          <span>MusicXML export</span>
          <span>Print-ready</span>
        </div>
      </div>

      <div className="syntax-feature-grid">
        {STAFFSCRIPT_FEATURES.map((feature) => (
          <div key={feature.title} className="syntax-feature-card">
            <strong>{feature.title}</strong>
            <p>{feature.copy}</p>
            <code>{feature.example}</code>
          </div>
        ))}
      </div>

      <div className="syntax-help">
        <div>
          <h3>Metadata</h3>
          <p>Place optional directives before the music.</p>
          <code>@version=0.1</code>
          <code>@title="Sketch"</code>
          <code>@clef=treble</code>
          <code>@key=Dm</code>
          <code>@tempo=120</code>
          <code>@time=5/4</code>
          <code>@dur=quarter</code>
        </div>
        <div>
          <h3>Keys</h3>
          <p>Name a key with a mode, or give a fifths count. Modes: major, minor, dorian, phrygian, lydian, mixolydian, aeolian, locrian. A @key line after the music changes key from the next bar.</p>
          <code>@key=Bb minor</code>
          <code>@key=D dorian</code>
          <code>@key=F# lydian</code>
          <code>@key=-3</code>
          <code>@key=G</code>
          <code>[key:Eb_major]</code>
        </div>
        <div>
          <h3>Notes</h3>
          <p>Use pitch and octave with an optional duration. You can write q, h, w, 8, 16, 32 or their names: quarter, half, whole, eighth, sixteenth, thirtysecond.</p>
          <code>C4 quarter</code>
          <code>F#3 h</code>
          <code>Bb5 8</code>
          <code>F##4 q</code>
          <code>Bbb3 q</code>
          <code>G5 16</code>
          <code>A5 32</code>
        </div>
        <div>
          <h3>Pauses</h3>
          <p>Use R, rest, or pause with optional duration.</p>
          <code>R w</code>
          <code>rest q</code>
          <code>pause 8</code>
        </div>
        <div>
          <h3>Slurs</h3>
          <p>Use parentheses around notes for smooth transitions.</p>
          <code>( C4 q, D4 q )</code>
          <code>( E4 8, F4 8, G4 h )</code>
        </div>
        <div>
          <h3>Chords</h3>
          <p>Prefix a chord with : to place it at the next note or rest. Chords do not use up time; change chords between notes as needed.</p>
          <code>:Cmaj7 C4 q, E4 q, G4 h</code>
          <code>:Dm7 D4 h, :G7 G4 h</code>
          <code>:F#dim R w</code>
          <p>Use an octave for notes (C4) and : for chords (:C7), so a dominant seventh cannot be confused with a high note. Older chord-only projects keep their original timing. To mix in notes, prefix chords with : and add notes or rests for timing.</p>
        </div>
        <div>
          <h3>Sections</h3>
          <p>Use named blocks or inline labels.</p>
          <code>section intro {'{'} D5 q {'}'}</code>
          <code>[intro] D5 q</code>
        </div>
        <div>
          <h3>Motifs</h3>
          <p>Define a phrase once and reuse it.</p>
          <code>@motif intro = ( D5 q, F5 q )</code>
          <code>@intro = ( D5 q, F5 q )</code>
          <code>use intro</code>
        </div>
        <div>
          <h3>Comments</h3>
          <p>Leave notes for yourself. Comments are ignored when rendering; text in quotes or [brackets] is never a comment. Ctrl+/ toggles them in the editor.</p>
          <code>// verse one, softer</code>
          <code>C4 q /* try E4 */ G4 h</code>
        </div>
        <div>
          <h3>Repeats</h3>
          <p>Repeat a block by count.</p>
          <code>repeat 2 {'{'} D5 q, F5 q {'}'}</code>
          <code>x2 {'{'} D5 q, F5 q {'}'}</code>
        </div>
        <div>
          <h3>Dynamics</h3>
          <p>Place before a note or chord.</p>
          {DYNAMIC_TOKENS.map((entry) => <code key={entry}>{entry}</code>)}
        </div>
        <div>
          <h3>Expression</h3>
          <p>Use built-ins or bracketed text.</p>
          {EXPRESSION_TOKENS.map((entry) => <code key={entry}>{entry}</code>)}
        </div>
        <div>
          <h3>Volume Change</h3>
          <p>Use hairpin shorthand or words.</p>
          {HAIRPIN_TOKENS.map((entry) => <code key={entry}>{entry}</code>)}
        </div>
        <div>
          <h3>Tempo</h3>
          <p>Set BPM in the metadata header (20-300).</p>
          <code>@tempo=120</code>
          <code>@tempo=72</code>
        </div>
        <div>
          <h3>Bars</h3>
          <p>Separate measures with a semicolon. Older scores may still use |.</p>
          <code>C4 w ; G4 w</code>
        </div>
      </div>

      <div className="syntax-workflow">
        <div>
          <strong>StaffScript Composer workflow</strong>
          <p>
            Use the composer buttons to stamp common structures, then edit the text directly when
            the phrase needs a human touch.
          </p>
          <div className="syntax-workflow__steps">
            {COMPOSER_STEPS.map((step, index) => (
              <span key={step}>{index + 1}. {step}</span>
            ))}
          </div>
        </div>
        <pre><code>{STAFFSCRIPT_STARTER}</code></pre>
      </div>

      <div className="syntax-examples">
        <div>
          <strong>StaffScript notes</strong>
          {NOTE_SYNTAX_EXAMPLES.map((example) => <code key={example}>{example}</code>)}
        </div>
        <div>
          <strong>Melody and chords</strong>
          {CHORD_SYNTAX_EXAMPLES.map((example) => <code key={example}>{example}</code>)}
        </div>
      </div>
    </>
  )
}
