import { Minus, Play, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { SectionCard } from '../../components/SectionCard'
import type { DurationSymbol, InputMode, ParseError } from '../../music/model/types'
import { DURATION_UNITS, FULL_MEASURE_UNITS, getMeasureCapacityUnits, parseDuration } from '../../music/theory/duration'
import { parseTimeSignature } from '../../music/theory/signatures'
import type { ExamplePreset } from './examples'
import { getCompletions, type Completion } from './completions'
import { highlightNotation } from './highlighting'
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
  { label: 'Natural', value: '' },
  { label: 'Sharp', value: '#' },
  { label: 'Flat', value: 'b' },
] as const
const DURATIONS: Array<{ label: string, value: DurationSymbol }> = [
  { label: 'Whole', value: 'w' },
  { label: 'Half', value: 'h' },
  { label: 'Quarter', value: 'q' },
  { label: 'Eighth', value: '8' },
  { label: '16th', value: '16' },
  { label: '32nd', value: '32' },
]
const DYNAMICS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const
const EXPRESSIONS = ['dolce', 'legato', 'staccato', 'tenuto', 'cantabile', 'espressivo', 'rit.', 'accel.'] as const
const REST_FILL_DURATIONS: DurationSymbol[] = ['w', 'h', 'q', '8', '16', '32']
const STAFFSCRIPT_SNIPPETS = [
  { label: 'Header', value: '@version=0.1\n@title="Take Five - 1st Flute"\n@instrument=flute\n@clef=treble\n@tempo=120\n@time=4/4\n@key=Dm\n@dur=q\n\n' },
  { label: 'Section', value: 'section theme {\n  D5 q, F5 q, A5 h\n}' },
  { label: 'Motif', value: '@motif call = ( D5 q, F5 q, A5 h )' },
  { label: 'Use motif', value: 'use call' },
  { label: 'Repeat', value: 'repeat 2 {\n  D5 q, F5 q, A5 h\n}' },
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
const RHYTHM_TOKEN_PATTERN = /:[^\s|;,()]+|\[[^\]]+\]|[|;,()]|[A-Ga-g](?:#|b)?\d+|[^\s|;,()]+/g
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
    const isPitch = /^[A-Ga-g](?:#|b)?\d+$/.test(token)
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

export function EditorPanel({
  examples,
  input,
  mode,
  errors,
  onDraftChange,
  onRender,
  onSelectExample,
}: EditorPanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const highlightRef = useRef<HTMLPreElement | null>(null)
  const highlights = useMemo(() => highlightNotation(input), [input])
  const highlightedSource = []
  let previousEnd = 0
  for (const token of highlights) {
    highlightedSource.push(input.slice(previousEnd, token.start))
    highlightedSource.push(<span key={token.start} className={token.className}>{input.slice(token.start, token.end)}</span>)
    previousEnd = token.end
  }
  highlightedSource.push(input.slice(previousEnd))

  useEffect(() => {
    const textarea = textareaRef.current
    const highlight = highlightRef.current
    if (!textarea || !highlight) return
    const syncSize = () => {
      highlight.style.width = `${textarea.clientWidth}px`
      highlight.style.height = `${textarea.clientHeight}px`
      highlight.scrollTop = textarea.scrollTop
      highlight.scrollLeft = textarea.scrollLeft
    }
    syncSize()
    const observer = new ResizeObserver(syncSize)
    observer.observe(textarea)
    return () => observer.disconnect()
  }, [])
  const [builderOpen, setBuilderOpen] = useState(false)
  const [duration, setDuration] = useState<DurationSymbol>('q')
  const [octave, setOctave] = useState(4)
  const [accidental, setAccidental] = useState<(typeof ACCIDENTALS)[number]['value']>('')
  const [chordRoot, setChordRoot] = useState<(typeof CHORD_ROOTS)[number]>('C')
  const [chordQuality, setChordQuality] = useState<(typeof CHORD_QUALITIES)[number]['value']>('maj7')
  const [completionState, setCompletionState] = useState<{ items: Completion[], selected: number } | null>(null)
  useEffect(() => {
    if (!completionState) return
    const list = document.getElementById('staffscript-completions')
    const option = document.getElementById(`staffscript-completion-${completionState.selected}`)
    if (!list || !option) return
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight
    }
  }, [completionState])

  const activeMeasureLabel = getActiveMeasureLabel(input)

  const updateCompletions = (value: string, start: number, end: number, explicit = false) => {
    const items = start === end ? getCompletions(value, start, mode, explicit) : []
    setCompletionState(items.length ? { items, selected: 0 } : null)
  }

  const acceptCompletion = (item: Completion) => {
    const next = input.slice(0, item.start) + item.insert + input.slice(item.end)
    const cursor = item.start + (item.cursor ?? item.insert.length)
    onDraftChange(mode, next)
    setCompletionState(null)
    requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(cursor, cursor)
    })
  }

  const handleCompletionKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.ctrlKey && event.code === 'Space') {
      event.preventDefault()
      updateCompletions(input, event.currentTarget.selectionStart, event.currentTarget.selectionEnd, true)
      return
    }
    if (!completionState) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') {
      setCompletionState(null)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setCompletionState(null)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setCompletionState({ ...completionState, selected: (completionState.selected + direction + completionState.items.length) % completionState.items.length })
    } else if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const item = completionState.items[completionState.selected]
      if (item) {
        event.preventDefault()
        acceptCompletion(item)
      }
    }
  }

  const insertToken = (token: string, nextMode = mode, smartRhythm?: { duration: DurationSymbol }) => {
    const textarea = textareaRef.current
    if (!textarea) {
      const smartToken = smartRhythm ? makeSmartRhythmToken(input, token, smartRhythm.duration, false) : token
      onDraftChange(nextMode, joinToken(input, smartToken, nextMode))
      return
    }

    const selectionStart = textarea.selectionStart
    const selectionEnd = textarea.selectionEnd
    const before = input.slice(0, selectionStart)
    const after = input.slice(selectionEnd)
    const smartToken = smartRhythm ? makeSmartRhythmToken(before, token, smartRhythm.duration, after.trim().length > 0) : token
    const nextBefore = joinToken(before, smartToken, nextMode)
    const needsTrailingSpace = after.length > 0 && !/^\s/.test(after)
    const nextInput = `${nextBefore}${needsTrailingSpace ? ' ' : ''}${after}`
    const nextCursor = nextBefore.length + (needsTrailingSpace ? 1 : 0)

    onDraftChange(nextMode, nextInput)
    window.requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(nextCursor, nextCursor)
    })
  }

  const insertSnippet = (snippet: string, nextMode = mode) => {
    const textarea = textareaRef.current
    if (!textarea) {
      onDraftChange(nextMode, joinToken(input, snippet, nextMode))
      return
    }

    const selectionStart = textarea.selectionStart
    const selectionEnd = textarea.selectionEnd
    const before = input.slice(0, selectionStart)
    const after = input.slice(selectionEnd)
    const needsLeadingBreak = before.trim().length > 0 && !/[\s|;{]\s*$/.test(before) && snippet.includes('\n')
    const needsTrailingBreak = after.trim().length > 0 && snippet.includes('\n') && !/^\s/.test(after)
    const insertion = `${needsLeadingBreak ? '\n' : ''}${snippet}${needsTrailingBreak ? '\n' : ''}`
    const nextInput = `${before}${insertion}${after}`
    const nextCursor = before.length + insertion.length

    onDraftChange(nextMode, nextInput)
    window.requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(nextCursor, nextCursor)
    })
  }

  const handleSelectExample = (exampleId: string) => {
    const example = examples.find((entry) => entry.id === exampleId)
    if (example) {
      onDraftChange(example.mode, example.input)
    }

    onSelectExample(exampleId)
  }

  const handleInputChange = (nextInput: string) => {
    onDraftChange(mode, nextInput)
  }

  const insertNote = (step: (typeof NOTE_STEPS)[number]) => {
    insertToken(`${step}${accidental}${octave} ${duration}`, mode, { duration })
  }

  const insertRest = () => {
    insertToken(`R ${duration}`, mode, { duration })
  }

  const insertMeasureFill = () => {
    const textarea = textareaRef.current
    const source = textarea ? input.slice(0, textarea.selectionStart) : input
    insertToken(makeMeasureFillToken(source), mode)
  }

  const insertChord = () => {
    insertToken(`:${chordRoot}${chordQuality}`, mode)
  }

  const changeOctave = (step: number) => {
    setOctave((current) => Math.max(1, Math.min(8, current + step)))
  }

  const parsedBpm = parseBpmFromInput(input)
  const bpm = parsedBpm ?? 96

  const changeBpm = (step: number) => {
    const next = Math.max(20, Math.min(300, bpm + step))
    onDraftChange(mode, setBpmInInput(input, next))
  }

  return (
    <SectionCard title="StaffScript Composer" className="composer-card">
      <div className="editor-toolbar">
      <select
        className="examples-select"
        aria-label="Load example"
        value=""
        onChange={(event) => { if (event.target.value) handleSelectExample(event.target.value) }}
      >
        <option value="">Examples</option>
        {examples.map((example) => <option key={example.id} value={example.id}>{example.label}</option>)}
      </select>
      <button
        type="button"
        className="builder-toggle"
        onClick={() => setBuilderOpen((open) => !open)}
        aria-expanded={builderOpen}
        aria-controls="notation-builder"
      >
        {builderOpen ? 'Hide tools' : 'Notation tools'}
      </button>
      </div>

      <div id="notation-builder" className="editor-builder" aria-label="Notation builder" hidden={!builderOpen}>
        <div className="builder-row">
          <div className="builder-group builder-group--staffscript">
            <span className="builder-label">StaffScript</span>
            <div className="staffscript-snippet-strip">
              {STAFFSCRIPT_SNIPPETS.map((snippet) => (
                <button key={snippet.label} type="button" onClick={() => insertSnippet(snippet.value)}>
                  {snippet.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <>
            <div className="builder-row builder-row--note-console">
              <div className="builder-group builder-group--duration">
                <span className="builder-label">Duration</span>
                <div className="builder-segmented" role="group" aria-label="Note duration">
                  {DURATIONS.map((entry) => (
                    <button
                      key={entry.value}
                      type="button"
                      className={duration === entry.value ? 'is-active' : undefined}
                      onClick={() => setDuration(entry.value)}
                      aria-pressed={duration === entry.value}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="builder-group builder-group--octave">
                <span className="builder-label">Octave</span>
                <button type="button" className="builder-icon-button" onClick={() => changeOctave(-1)} aria-label="Lower octave">
                  <Minus size={14} aria-hidden="true" />
                </button>
                <strong>{octave}</strong>
                <button type="button" className="builder-icon-button" onClick={() => changeOctave(1)} aria-label="Raise octave">
                  <Plus size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="builder-group builder-group--accidental">
                <span className="builder-label">Accidental</span>
                <div className="builder-segmented" role="group" aria-label="Accidental">
                  {ACCIDENTALS.map((entry) => (
                    <button
                      key={entry.label}
                      type="button"
                      className={accidental === entry.value ? 'is-active' : undefined}
                      onClick={() => setAccidental(entry.value)}
                      aria-pressed={accidental === entry.value}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="builder-group builder-group--tools">
                <span className="builder-label">Measure</span>
                <button type="button" onClick={insertRest}>Pause</button>
                <button type="button" onClick={insertMeasureFill}>Fill {activeMeasureLabel}</button>
                <button type="button" onClick={() => insertToken(';')}>Bar</button>
              </div>
            </div>

            <div className="builder-row">
              <div className="builder-group builder-group--pitch">
                <span className="builder-label">Pitch</span>
                <div className="pitch-grid" role="group" aria-label="Insert note">
                  {NOTE_STEPS.map((step) => (
                    <button key={step} type="button" className={`pitch-button pitch-button--${step.toLowerCase()}`} onClick={() => insertNote(step)}>
                      {step}{accidental}{octave}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
          <>
            <div className="builder-row builder-row--chord-console">
              <div className="builder-group builder-group--roots">
                <span className="builder-label">Root</span>
                <div className="chord-root-grid" role="group" aria-label="Chord root">
                  {CHORD_ROOTS.map((root) => (
                    <button
                      key={root}
                      type="button"
                      className={root === chordRoot ? 'is-active' : undefined}
                      onClick={() => setChordRoot(root)}
                      aria-pressed={root === chordRoot}
                    >
                      {root}
                    </button>
                  ))}
                </div>
              </div>

              <div className="builder-group builder-group--quality">
                <span className="builder-label">Quality</span>
                <div className="quality-grid" role="group" aria-label="Chord quality">
                  {CHORD_QUALITIES.map((quality) => (
                    <button
                      key={quality.label}
                      type="button"
                      className={quality.value === chordQuality ? 'is-active' : undefined}
                      onClick={() => setChordQuality(quality.value)}
                      aria-pressed={quality.value === chordQuality}
                    >
                      {quality.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="builder-group builder-group--tools">
                <span className="builder-label">Chord</span>
                <button type="button" onClick={insertChord}>{chordRoot}{chordQuality}</button>
                <button type="button" onClick={() => insertToken(';')}>Bar</button>
              </div>
            </div>

            <div className="builder-row">
              <div className="builder-group builder-group--progression">
                <span className="builder-label">Progression</span>
                <div className="progression-strip">
                  {CHORD_PROGRESSIONS.map((progression) => (
                    <button key={progression.label} type="button" onClick={() => insertToken(progression.value.replace(/(^|[\s|;])([A-G][^\s|;]*)/g, '$1:$2'), mode)}>
                      {progression.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>

        <div className="builder-row builder-row--expression-console">
          <div className="builder-group">
            <span className="builder-label">Dynamics</span>
            <div className="token-strip" role="group" aria-label="Dynamics">
              {DYNAMICS.map((dynamic) => (
                <button key={dynamic} type="button" onClick={() => insertToken(dynamic)}>
                  {dynamic}
                </button>
              ))}
            </div>
          </div>

          <div className="builder-group">
            <span className="builder-label">Expression</span>
            <div className="token-strip" role="group" aria-label="Expression">
              {EXPRESSIONS.map((expression) => (
                <button key={expression} type="button" onClick={() => insertToken(expression)}>
                  {expression}
                </button>
              ))}
              <button type="button" onClick={() => insertToken('<')}>cresc</button>
              <button type="button" onClick={() => insertToken('>')}>dim</button>
              <button type="button" onClick={() => insertToken('(')}>slur start</button>
              <button type="button" onClick={() => insertToken(')')}>slur end</button>
            </div>
          </div>

          <div className="builder-group builder-group--tempo">
            <span className="builder-label">Tempo</span>
            <button type="button" className="builder-icon-button" onClick={() => changeBpm(-4)} aria-label="Slower">
              <Minus size={14} aria-hidden="true" />
            </button>
            <strong className={parsedBpm === null ? 'builder-bpm builder-bpm--default' : 'builder-bpm'}>
              {bpm}
            </strong>
            <button type="button" className="builder-icon-button" onClick={() => changeBpm(4)} aria-label="Faster">
              <Plus size={14} aria-hidden="true" />
            </button>
            <span className="builder-bpm-unit">BPM</span>
          </div>
        </div>
      </div>

      <label className="visually-hidden" htmlFor="staffsmith-input">
        StaffScript source
      </label>
      <div className="editor-input-area">
      <pre className="editor-highlight" ref={highlightRef} aria-hidden="true">{highlightedSource}{input.endsWith('\n') ? '\n' : ''}</pre>
      <textarea
        ref={textareaRef}
        id="staffsmith-input"
        className="editor-textarea"
        rows={12}
        value={input}
        onChange={(event) => {
          handleInputChange(event.target.value)
          updateCompletions(event.target.value, event.target.selectionStart, event.target.selectionEnd)
        }}
        onScroll={(event) => {
          if (highlightRef.current) {
            highlightRef.current.scrollTop = event.currentTarget.scrollTop
            highlightRef.current.scrollLeft = event.currentTarget.scrollLeft
          }
        }}
        onKeyDown={handleCompletionKey}
        onClick={(event) => updateCompletions(input, event.currentTarget.selectionStart, event.currentTarget.selectionEnd)}
        onBlur={() => setCompletionState(null)}
        aria-autocomplete="list"
        aria-controls={completionState ? 'staffscript-completions' : undefined}
        aria-activedescendant={completionState ? `staffscript-completion-${completionState.selected}` : undefined}
        aria-describedby="staffscript-completion-help"
        placeholder={'@dur=q\n:Cmaj7 C4, E4, G4 h'}
      />

      {completionState ? (
        <div className="completion-panel">
          <div className="completion-panel__header">Suggestions <span>↑ ↓ select · Enter or Tab insert · Esc close</span></div>
          <div id="staffscript-completions" className="completion-list" role="listbox" aria-label="StaffScript suggestions">
            {completionState.items.map((item, index) => (
              <div
                id={`staffscript-completion-${index}`}
                key={`${item.label}-${item.detail}`}
                role="option"
                aria-selected={index === completionState.selected}
                className={index === completionState.selected ? 'completion-option is-active' : 'completion-option'}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => acceptCompletion(item)}
                onMouseEnter={() => setCompletionState({ ...completionState, selected: index })}
              >
                <code>{item.label}</code><span>{item.detail}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      </div>
      <div className="notation-legend" aria-label="Notation colors: notes by letter; chords by quality">
        <span>Notes</span>
        {NOTE_STEPS.map((step) => <span key={step} className={`notation-note notation-note--${step.toLowerCase()}`}>{step}</span>)}
        <span className="notation-legend__separator" aria-hidden="true">·</span>
        <span>Chords</span>
        <span className="notation-chord notation-chord--gold">major</span>
        <span className="notation-chord notation-chord--silver">minor</span>
        <span className="notation-chord notation-chord--copper">dominant</span>
        <span className="notation-chord notation-chord--steel">other</span>
      </div>
      <p id="staffscript-completion-help" className="completion-help">Suggestions appear as you type. Press Ctrl+Space to browse.</p>

      <div className="editor-actions">
        <button type="button" className="render-button" onClick={() => onRender(mode, input)}>
          <Play size={16} aria-hidden="true" />
          Render
        </button>
        <p className={errors.length > 0 ? 'helper-text helper-text--error' : 'helper-text'}>
          Notes, rests and chords: :Cmaj7 C4 q, E4 q, G4 h
        </p>
      </div>
    </SectionCard>
  )
}
