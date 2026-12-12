import { Minus, Play, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { SectionCard } from '../../components/SectionCard'
import type { DurationSymbol, InputMode, ParseError } from '../../music/model/types'
import { DURATION_UNITS, FULL_MEASURE_UNITS, getMeasureCapacityUnits, parseDuration } from '../../music/theory/duration'
import { KEY_MODES, KEY_TONICS, parseKeySignature, parseTimeSignature } from '../../music/theory/signatures'
import type { ExamplePreset } from './examples'
import { StaffScriptEditor, type StaffScriptEditorHandle } from './cm/StaffScriptEditor'
import { describeKey, findHeaderKey, setHeaderKey } from './headerKey'
import './EditorPanel.css'

type EditorPanelProps = {
  examples: ExamplePreset[]
  input: string
  mode: InputMode
  errors: ParseError[]
  onDraftChange: (mode: InputMode, input: string) => void
  onRender: (mode: InputMode, input: string) => void
  onSelectExample: (exampleId: string) => void
}

const NOTE_STEPS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
const ACCIDENTALS = [
  { label: 'Natural', symbol: '♮', value: '' },
  { label: 'Sharp', symbol: '♯', value: '#' },
  { label: 'Flat', symbol: '♭', value: 'b' },
] as const
const DURATIONS: Array<{ label: string, short: string, value: DurationSymbol }> = [
  { label: 'Whole note', short: '1', value: 'w' },
  { label: 'Half note', short: '1/2', value: 'h' },
  { label: 'Quarter note', short: '1/4', value: 'q' },
  { label: 'Eighth note', short: '1/8', value: '8' },
  { label: 'Sixteenth note', short: '1/16', value: '16' },
  { label: 'Thirty-second note', short: '1/32', value: '32' },
]
const DYNAMICS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const
const EXPRESSION_GROUPS = [
  { label: 'General', values: ['dolce', 'legato', 'staccato', 'staccatissimo', 'tenuto', 'cantabile', 'espressivo', 'sostenuto', 'marcato', 'maestoso', 'agitato', 'leggiero', 'pesante', 'rit.', 'accel.', 'subito', 'morendo', 'calando', 'grazioso', 'con-brio', 'cantando'] },
  { label: 'Strings', values: ['arco', 'pizzicato', 'col-legno', 'sul-ponticello', 'sul-tasto', 'con-sordino', 'senza-sordino', 'spiccato', 'tremolo', 'divisi', 'unison', 'harmonics', 'ricochet', 'ordinario', 'sul-G', 'jete'] },
  { label: 'Winds & brass', values: ['flutter', 'sforzando', 'martellato', 'lip-trill', 'frullato', 'slap-tongue', 'breathy', 'harmon-mute', 'stopped', 'bell-up', 'open'] },
  { label: 'Harp, keys & percussion', values: ['glissando', 'roll', 'secco', 'bisbigliando', 'una-corda', 'tre-corde', 'bowed', 'rim-shot'] },
] as const
const REST_FILL_DURATIONS: DurationSymbol[] = ['w', 'h', 'q', '8', '16', '32']
const STAFFSCRIPT_SNIPPETS = [
  { label: 'Key change', value: '\n@key=G major\n' },
  { label: 'Header', value: '@version=0.1\n@title="Take Five - 1st Flute"\n@instrument=flute\n@clef=treble\n@tempo=120\n@time=4/4\n@key=Dm\n@dur=q\n\n' },
  { label: 'Section', value: 'section theme {\n  D5 q, F5 q, A5 h\n}' },
  { label: 'Motif', value: '@motif call = ( D5 q, F5 q, A5 h )' },
  { label: 'Use motif', value: 'use call' },
  { label: 'Repeat', value: 'repeat 2 {\n  D5 q, F5 q, A5 h\n}' },
  { label: 'Left hand', value: 'left {\n  C3 q, ::Cmaj7 h\n}' },
  { label: 'Comment', value: '// note to self' },
  { label: 'Airy', value: '[airy flute]' },
] as const
const CHORD_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'] as const
const CHORD_QUALITIES = [
  { label: 'maj', value: '' },
  { label: 'min', value: 'm' },
  { label: 'maj7', value: 'maj7' },
  { label: 'm7', value: 'm7' },
  { label: '7', value: '7' },
  { label: 'dim', value: 'dim' },
  { label: 'aug', value: 'aug' },
  { label: 'sus2', value: 'sus2' },
  { label: 'sus4', value: 'sus4' },
] as const
const CHORD_PROGRESSIONS = [
  { label: 'ii V I', value: 'Dm7 ; G7 ; Cmaj7' },
  { label: 'I vi ii V', value: 'Cmaj7 ; Am7 ; Dm7 ; G7' },
  { label: '12-bar start', value: 'C7 ; F7 ; C7 ; C7' },
  { label: 'minor i VI VII', value: 'Am ; F ; G ; Am' },
] as const
const RHYTHM_TOKEN_PATTERN = /:[^\s|;,()]+|\[[^\]]+\]|[|;,()]|[A-Ga-g](?:##|bb|#|b)?\d+|[^\s|;,()]+/g
const TEMPO_RE = /^@tempo=(\d+).*$/im
const TIME_RE = /^@time=(.+)$/im

function parseBpmFromInput(input: string): number | null {
  const match = input.match(TEMPO_RE)
  if (!match) {
    return null
  }
  const parsed = parseInt(match[1] ?? '', 10)
  return Number.isFinite(parsed) ? Math.max(20, Math.min(300, parsed)) : null
}

function setBpmInInput(input: string, bpm: number): string {
  const match = input.match(TEMPO_RE)
  if (match) {
    return input.replace(TEMPO_RE, `@tempo=${bpm}`)
  }

  return `@tempo=${bpm}${input ? `\n${input}` : ''}`
}

function joinToken(input: string, token: string, mode: InputMode) {
  const trimmedToken = token.trim()
  if (!trimmedToken) {
    return input
  }

  const trimmedInput = input.trimEnd()
  if (!trimmedInput) {
    return trimmedToken
  }

  if (/^[|;]/.test(trimmedToken)) {
    return `${trimmedInput} ${trimmedToken}`
  }

  const separator = mode === 'notes' && !/[|;,]$/.test(trimmedInput)
    ? ', '
    : ' '

  return `${trimmedInput}${separator}${trimmedToken}`.trimStart()
}

function getCurrentMeasureUnits(input: string) {
  const tokens = input.match(RHYTHM_TOKEN_PATTERN) ?? []
  const lastBar = tokens.findLastIndex((token) => token === '|' || token === ';')
  const measureTokens = tokens.slice(lastBar + 1)
  const defaultMatch = input.match(/^\s*@dur\s*=\s*(\w+)\s*$/im)
  const defaultDuration = parseDuration(defaultMatch?.[1] ?? '') ?? 'q'
  let units = 0

  for (let index = 0; index < measureTokens.length; index += 1) {
    const token = measureTokens[index] ?? ''
    const isPitch = /^[A-Ga-g](?:##|bb|#|b)?\d+$/.test(token)
    const isRest = /^r(?:est)?$/i.test(token) || /^pause$/i.test(token)
    if (!isPitch && !isRest) continue
    const duration = parseDuration(measureTokens[index + 1] ?? '')
    units += DURATION_UNITS[duration ?? defaultDuration]
    if (duration) index += 1
  }
  return units
}

function getActiveMeasureCapacityUnits(input: string) {
  const timeMatch = input.match(TIME_RE)
  const parsedTime = timeMatch?.[1] ? parseTimeSignature(timeMatch[1]) : null

  return parsedTime ? getMeasureCapacityUnits(parsedTime.beats, parsedTime.beatType) : FULL_MEASURE_UNITS
}

function getActiveMeasureLabel(input: string) {
  const timeMatch = input.match(TIME_RE)
  const parsedTime = timeMatch?.[1] ? parseTimeSignature(timeMatch[1]) : null

  return parsedTime ? `${parsedTime.beats}/${parsedTime.beatType}` : '4/4'
}

function makeSmartRhythmToken(input: string, token: string, duration: DurationSymbol, hasTrailingSource: boolean) {
  const currentUnits = getCurrentMeasureUnits(input)
  const measureCapacityUnits = getActiveMeasureCapacityUnits(input)
  const tokenUnits = DURATION_UNITS[duration]
  const needsLeadingBar = currentUnits > 0 && currentUnits + tokenUnits > measureCapacityUnits
  const nextUnits = needsLeadingBar ? tokenUnits : currentUnits + tokenUnits
  const needsClosingBar = !hasTrailingSource && nextUnits === measureCapacityUnits

  return `${needsLeadingBar ? '; ' : ''}${token}${needsClosingBar ? ' ;' : ''}`
}

function makeMeasureFillToken(input: string) {
  const currentUnits = getCurrentMeasureUnits(input)
  const measureCapacityUnits = getActiveMeasureCapacityUnits(input)
  if (currentUnits <= 0 || currentUnits >= measureCapacityUnits) {
    return ';'
  }

  let remainingUnits = measureCapacityUnits - currentUnits
  const rests: string[] = []

  for (const duration of REST_FILL_DURATIONS) {
    const durationUnits = DURATION_UNITS[duration]
    while (remainingUnits >= durationUnits) {
      rests.push(`R ${duration}`)
      remainingUnits -= durationUnits
    }
  }

  return `${rests.join(', ')} ;`
}

type EntryTab = 'notes' | 'chords' | 'marks'
const ENTRY_TABS: Array<{ id: EntryTab, label: string }> = [
  { id: 'notes', label: 'Notes' },
  { id: 'chords', label: 'Chords' },
  { id: 'marks', label: 'Marks' },
]
const ENTRY_STORAGE_KEY = 'staffsmith.entry-panel'

function readEntryPreference(): { open: boolean, tab: EntryTab } {
  try {
    const stored = JSON.parse(window.localStorage.getItem(ENTRY_STORAGE_KEY) ?? 'null') as { open?: boolean, tab?: string } | null
    const tab = ENTRY_TABS.find((entry) => entry.id === stored?.tab)?.id ?? 'notes'
    return { open: stored?.open ?? true, tab }
  } catch {
    return { open: true, tab: 'notes' }
  }
}

function formatBeats(units: number) {
  const beats = units / DURATION_UNITS.q
  return Number.isInteger(beats) ? String(beats) : beats.toFixed(2).replace(/0+$/, '')
}

export function EditorPanel({
  examples,
  input,
  mode,
  errors,
  onDraftChange,
  onRender,
  onSelectExample,
}: EditorPanelProps) {
  const editorRef = useRef<StaffScriptEditorHandle | null>(null)
  const [{ open: entryOpen, tab: entryTab }, setEntry] = useState(readEntryPreference)
  const [duration, setDuration] = useState<DurationSymbol>('q')
  const [octave, setOctave] = useState(4)
  const [accidental, setAccidental] = useState<(typeof ACCIDENTALS)[number]['value']>('')
  const [chordRoot, setChordRoot] = useState<(typeof CHORD_ROOTS)[number]>('C')
  const [chordQuality, setChordQuality] = useState<(typeof CHORD_QUALITIES)[number]['value']>('maj7')
  const [cursor, setCursor] = useState(0)

  useEffect(() => {
    try {
      window.localStorage.setItem(ENTRY_STORAGE_KEY, JSON.stringify({ open: entryOpen, tab: entryTab }))
    } catch {
      // Preference storage is optional.
    }
  }, [entryOpen, entryTab])

  const selection = () => editorRef.current?.getSelection() ?? { from: input.length, to: input.length }

  const placeCursor = (position: number) => {
    window.requestAnimationFrame(() => editorRef.current?.setCursor(position))
  }

  const insertToken = (token: string, smartRhythm?: { duration: DurationSymbol }) => {
    const { from, to } = selection()
    const before = input.slice(0, from)
    const after = input.slice(to)
    const smartToken = smartRhythm ? makeSmartRhythmToken(before, token, smartRhythm.duration, after.trim().length > 0) : token
    const nextBefore = joinToken(before, smartToken, mode)
    const needsTrailingSpace = after.length > 0 && !/^\s/.test(after)
    onDraftChange(mode, `${nextBefore}${needsTrailingSpace ? ' ' : ''}${after}`)
    placeCursor(nextBefore.length + (needsTrailingSpace ? 1 : 0))
  }

  const insertSnippet = (snippet: string) => {
    const { from, to } = selection()
    const before = input.slice(0, from)
    const after = input.slice(to)
    const needsLeadingBreak = before.trim().length > 0 && !/[\s|;{]\s*$/.test(before) && snippet.includes('\n')
    const needsTrailingBreak = after.trim().length > 0 && snippet.includes('\n') && !/^\s/.test(after)
    const insertion = `${needsLeadingBreak ? '\n' : ''}${snippet}${needsTrailingBreak ? '\n' : ''}`
    onDraftChange(mode, `${before}${insertion}${after}`)
    placeCursor(before.length + insertion.length)
  }

  const insertNote = (step: (typeof NOTE_STEPS)[number]) => {
    insertToken(`${step}${accidental}${octave} ${duration}`, { duration })
  }

  const insertMeasureFill = () => {
    insertToken(makeMeasureFillToken(input.slice(0, selection().from)))
  }

  const changeOctave = (step: number) => {
    setOctave((current) => Math.max(1, Math.min(8, current + step)))
  }

  const parsedBpm = parseBpmFromInput(input)
  const bpm = parsedBpm ?? 96

  const headerKey = findHeaderKey(input)
  const currentKey = describeKey(headerKey?.value)
  const keyTonics: readonly string[] = currentKey && !KEY_TONICS.some((tonic) => tonic === currentKey.tonic)
    ? [...KEY_TONICS, currentKey.tonic]
    : KEY_TONICS
  const keyOptionValid = (tonic: string, keyMode: string) => parseKeySignature(`${tonic} ${keyMode}`) !== null
  const changeKey = (tonic: string, keyMode: string) => {
    if (keyOptionValid(tonic, keyMode)) {
      onDraftChange(mode, setHeaderKey(input, `${tonic} ${keyMode}`))
    }
  }

  const changeBpm = (step: number) => {
    onDraftChange(mode, setBpmInInput(input, Math.max(20, Math.min(300, bpm + step))))
  }

  const before = input.slice(0, cursor)
  const line = before.split('\n').length
  const column = cursor - before.lastIndexOf('\n')
  const measureUnits = getCurrentMeasureUnits(before)
  const capacityUnits = getActiveMeasureCapacityUnits(input)
  const activeMeasureLabel = getActiveMeasureLabel(input)

  return (
    <SectionCard title="StaffScript Composer" className="composer-card">
      <div className="editor-toolbar" role="toolbar" aria-label="Composer toolbar">
        <select
          className="examples-select"
          aria-label="Load example"
          value=""
          onChange={(event) => { if (event.target.value) onSelectExample(event.target.value) }}
        >
          <option value="">Examples</option>
          {examples.map((example) => <option key={example.id} value={example.id}>{example.label}</option>)}
        </select>
        <select
          className="examples-select"
          aria-label="Insert snippet"
          value=""
          onChange={(event) => {
            const snippet = STAFFSCRIPT_SNIPPETS.find((entry) => entry.label === event.target.value)
            if (snippet) insertSnippet(snippet.value)
          }}
        >
          <option value="">Insert…</option>
          {STAFFSCRIPT_SNIPPETS.map((snippet) => <option key={snippet.label} value={snippet.label}>{snippet.label}</option>)}
        </select>

        <div className="toolbar-stepper" role="group" aria-label="Tempo">
          <button type="button" className="builder-icon-button" onClick={() => changeBpm(-4)} aria-label="Slower">
            <Minus size={13} aria-hidden="true" />
          </button>
          <strong className={parsedBpm === null ? 'builder-bpm builder-bpm--default' : 'builder-bpm'} title="Tempo in beats per minute">
            {bpm}<small>bpm</small>
          </strong>
          <button type="button" className="builder-icon-button" onClick={() => changeBpm(4)} aria-label="Faster">
            <Plus size={13} aria-hidden="true" />
          </button>
        </div>

        <div className="toolbar-key" role="group" aria-label="Key signature">
          <select
            className="examples-select"
            aria-label="Key tonic"
            title="Key signature of the whole piece (@key). Key changes inside the music are written as @key lines between bars."
            value={currentKey?.tonic ?? ''}
            onChange={(event) => { if (event.target.value) changeKey(event.target.value, currentKey?.mode ?? 'major') }}
          >
            <option value="">Key…</option>
            {keyTonics.map((tonic) => (
              <option key={tonic} value={tonic} disabled={!keyOptionValid(tonic, currentKey?.mode ?? 'major')}>{tonic}</option>
            ))}
          </select>
          <select
            className="examples-select"
            aria-label="Key mode"
            value={currentKey?.mode ?? 'major'}
            onChange={(event) => changeKey(currentKey?.tonic ?? 'C', event.target.value)}
          >
            {KEY_MODES.map((keyMode) => (
              <option key={keyMode} value={keyMode} disabled={!keyOptionValid(currentKey?.tonic ?? 'C', keyMode)}>{keyMode}</option>
            ))}
          </select>
        </div>

        <span className="toolbar-spacer" />
        <div className="entry-tabs" role="tablist" aria-label="Note entry">
          {ENTRY_TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`entry-tab-${entry.id}`}
              aria-selected={entryOpen && entryTab === entry.id}
              aria-controls={`entry-panel-${entry.id}`}
              className={entryOpen && entryTab === entry.id ? 'is-active' : undefined}
              onClick={() => setEntry((current) => (
                current.open && current.tab === entry.id ? { open: false, tab: entry.id } : { open: true, tab: entry.id }
              ))}
              title={entryOpen && entryTab === entry.id ? `Hide ${entry.label.toLowerCase()} entry` : `Show ${entry.label.toLowerCase()} entry`}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <button type="button" className="render-button" onClick={() => onRender(mode, input)} title="Render score (Ctrl+Enter)">
          <Play size={15} aria-hidden="true" />
          Render
        </button>
      </div>

      <div id="notation-builder" className="editor-builder" hidden={!entryOpen}>
        {entryTab === 'notes' ? (
          <div className="entry-panel" role="tabpanel" id="entry-panel-notes" aria-labelledby="entry-tab-notes">
            <div className="builder-group">
              <span className="builder-label">Pitch</span>
              <div className="pitch-grid" role="group" aria-label="Insert note">
                {NOTE_STEPS.map((step) => (
                  <button key={step} type="button" className={`pitch-button pitch-button--${step.toLowerCase()}`} onClick={() => insertNote(step)}>
                    {step}{accidental}{octave}
                  </button>
                ))}
              </div>
            </div>
            <div className="builder-group">
              <span className="builder-label">Length</span>
              <div className="builder-segmented" role="group" aria-label="Note duration">
                {DURATIONS.map((entry) => (
                  <button
                    key={entry.value}
                    type="button"
                    className={duration === entry.value ? 'is-active' : undefined}
                    onClick={() => setDuration(entry.value)}
                    aria-pressed={duration === entry.value}
                    aria-label={entry.label}
                    title={entry.label}
                  >
                    {entry.short}
                  </button>
                ))}
              </div>
            </div>
            <div className="builder-group">
              <span className="builder-label">Accidental</span>
              <div className="builder-segmented" role="group" aria-label="Accidental">
                {ACCIDENTALS.map((entry) => (
                  <button
                    key={entry.label}
                    type="button"
                    className={accidental === entry.value ? 'is-active' : undefined}
                    onClick={() => setAccidental(entry.value)}
                    aria-pressed={accidental === entry.value}
                    aria-label={entry.label}
                    title={entry.label}
                  >
                    {entry.symbol}
                  </button>
                ))}
              </div>
            </div>
            <div className="builder-group">
              <span className="builder-label">Octave</span>
              <div className="toolbar-stepper" role="group" aria-label="Octave">
                <button type="button" className="builder-icon-button" onClick={() => changeOctave(-1)} aria-label="Lower octave">
                  <Minus size={13} aria-hidden="true" />
                </button>
                <strong>{octave}</strong>
                <button type="button" className="builder-icon-button" onClick={() => changeOctave(1)} aria-label="Raise octave">
                  <Plus size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="builder-group">
              <span className="builder-label">Measure</span>
              <button type="button" onClick={() => insertToken(`R ${duration}`, { duration })} title="Insert a rest of the chosen length">Rest</button>
              <button type="button" onClick={insertMeasureFill} title="Fill the rest of this bar with rests">Fill {activeMeasureLabel}</button>
              <button type="button" onClick={() => insertToken(';')} title="Insert a bar line">Bar</button>
            </div>
          </div>
        ) : null}

        {entryTab === 'chords' ? (
          <div className="entry-panel" role="tabpanel" id="entry-panel-chords" aria-labelledby="entry-tab-chords">
            <div className="builder-group">
              <span className="builder-label">Chord</span>
              <select aria-label="Chord root" value={chordRoot} onChange={(event) => setChordRoot(event.target.value as typeof chordRoot)}>
                {CHORD_ROOTS.map((root) => <option key={root} value={root}>{root}</option>)}
              </select>
              <select aria-label="Chord quality" value={chordQuality} onChange={(event) => setChordQuality(event.target.value as typeof chordQuality)}>
                {CHORD_QUALITIES.map((quality) => <option key={quality.label} value={quality.value}>{quality.label}</option>)}
              </select>
            </div>
            <div className="builder-group">
              <span className="builder-label">Insert as</span>
              <button type="button" onClick={() => insertToken(`:${chordRoot}${chordQuality}`)} title="A chord symbol above the staff">
                Symbol <code>:{chordRoot}{chordQuality}</code>
              </button>
              <button type="button" onClick={() => insertToken(`::${chordRoot}${chordQuality} ${duration}`, { duration })} title="Stacked notes on the staff, e.g. for a left hand">
                Notes <code>::{chordRoot}{chordQuality}</code>
              </button>
            </div>
            <div className="builder-group">
              <span className="builder-label">Progression</span>
              <select
                aria-label="Insert chord progression"
                value=""
                onChange={(event) => {
                  const progression = CHORD_PROGRESSIONS.find((entry) => entry.label === event.target.value)
                  if (progression) insertToken(progression.value.replace(/(^|[\s|;])([A-G][^\s|;]*)/g, '$1:$2'))
                }}
              >
                <option value="">Choose…</option>
                {CHORD_PROGRESSIONS.map((progression) => <option key={progression.label} value={progression.label}>{progression.label}</option>)}
              </select>
            </div>
          </div>
        ) : null}

        {entryTab === 'marks' ? (
          <div className="entry-panel" role="tabpanel" id="entry-panel-marks" aria-labelledby="entry-tab-marks">
            <div className="builder-group">
              <span className="builder-label">Dynamics</span>
              <div className="builder-segmented" role="group" aria-label="Dynamics">
                {DYNAMICS.map((dynamic) => (
                  <button key={dynamic} type="button" className="dynamic-button" onClick={() => insertToken(dynamic)}>{dynamic}</button>
                ))}
              </div>
            </div>
            <div className="builder-group">
              <span className="builder-label">Shape</span>
              <button type="button" onClick={() => insertToken('<')} title="Crescendo">cresc.</button>
              <button type="button" onClick={() => insertToken('>')} title="Diminuendo">dim.</button>
              <button type="button" onClick={() => insertToken('(')} title="Start a slur">( slur</button>
              <button type="button" onClick={() => insertToken(')')} title="End a slur">slur )</button>
            </div>
            <div className="builder-group">
              <span className="builder-label">Expression</span>
              <select
                aria-label="Insert expression"
                value=""
                onChange={(event) => { if (event.target.value) insertToken(event.target.value) }}
              >
                <option value="">Choose…</option>
                {EXPRESSION_GROUPS.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.values.map((expression) => <option key={expression} value={expression}>{expression.replaceAll('-', ' ')}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
        ) : null}
      </div>

      <div className="editor-input-area staffscript-editor">
        <StaffScriptEditor
          ref={editorRef}
          value={input}
          mode={mode}
          errors={errors}
          placeholder={'@dur=q\n:Cmaj7 C4, E4, G4 h'}
          onChange={(next) => onDraftChange(mode, next)}
          onRender={() => onRender(mode, input)}
          onCursorChange={setCursor}
        />
      </div>

      <div className="editor-statusbar">
        <span className="statusbar-item" title="Cursor position">Ln {line}, Col {column}</span>
        <span className="statusbar-item" title="Beats already filled in the bar at the cursor">
          Bar {formatBeats(measureUnits % capacityUnits === 0 && measureUnits > 0 ? capacityUnits : measureUnits)} / {formatBeats(capacityUnits)} beats
        </span>
        <span className="notation-legend" aria-label="Notation colors: notes by letter; chords by quality">
          {NOTE_STEPS.map((step) => <span key={step} className={`notation-note notation-note--${step.toLowerCase()}`}>{step}</span>)}
          <span className="notation-chord notation-chord--gold">maj</span>
          <span className="notation-chord notation-chord--silver">min</span>
          <span className="notation-chord notation-chord--copper">7</span>
        </span>
        <span className="toolbar-spacer" />
        <span
          role="status"
          className={errors.length > 0 ? 'statusbar-item statusbar-item--error' : 'statusbar-item'}
          title={errors[0]?.message}
        >
          {errors.length > 0 ? `${errors.length} problem${errors.length === 1 ? '' : 's'}: ${errors[0]?.message ?? ''}` : 'No problems'}
        </span>
        <span className="statusbar-item statusbar-item--hint">Ctrl+Enter render · Ctrl+Space suggest</span>
      </div>
    </SectionCard>
  )
}
