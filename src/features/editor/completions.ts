import type { InputMode } from '../../music/model/types'
import { findComments } from '../../music/parser/comments'
import { DYNAMIC_TOKENS, EXPRESSION_TOKENS } from '../../music/parser/syntaxGuide'

type Item = { label: string, insert: string, detail: string, cursor?: number }
export type Completion = Item & { start: number, end: number }

const directives: Item[] = [
  { label: '@version', insert: '@version=0.1', detail: 'StaffScript version' },
  { label: '@title', insert: '@title="Title"', detail: 'Score title', cursor: 8 },
  { label: '@composer', insert: '@composer="Name"', detail: 'Composer', cursor: 11 },
  { label: '@instrument', insert: '@instrument=flute', detail: 'Instrument name' },
  { label: '@clef', insert: '@clef=treble', detail: 'Clef' },
  { label: '@key', insert: '@key=C', detail: 'Key signature' },
  { label: '@time', insert: '@time=4/4', detail: 'Time signature' },
  { label: '@tempo', insert: '@tempo=120', detail: 'Tempo in BPM' },
  { label: '@mode', insert: '@mode=notes', detail: 'Notation mode' },
  { label: '@dur', insert: '@dur=q', detail: 'Default note duration' },
  { label: '@motif', insert: '@motif phrase = ( C4 q, E4 q, G4 h )', detail: 'Define a reusable phrase' },
]
const durations: Item[] = [
  { label: 'q', insert: 'q', detail: 'Quarter note' }, { label: 'h', insert: 'h', detail: 'Half note' },
  { label: 'w', insert: 'w', detail: 'Whole note' }, { label: '8', insert: '8', detail: 'Eighth note' },
  { label: '16', insert: '16', detail: 'Sixteenth note' }, { label: '32', insert: '32', detail: 'Thirty-second note' },
  { label: 'quarter', insert: 'quarter', detail: 'Quarter note' },
  { label: 'half', insert: 'half', detail: 'Half note' },
  { label: 'whole', insert: 'whole', detail: 'Whole note' },
  { label: 'eighth', insert: 'eighth', detail: 'Eighth note' },
  { label: 'sixteenth', insert: 'sixteenth', detail: 'Sixteenth note' },
  { label: 'thirtysecond', insert: 'thirtysecond', detail: 'Thirty-second note' },
]
const common: Item[] = [
  { label: 'section', insert: 'section theme {\n  C4 q, E4 q, G4 h\n}', detail: 'Named section' },
  { label: 'repeat', insert: 'repeat 2 {\n  C4 q, E4 q, G4 h\n}', detail: 'Repeat a phrase' },
  { label: 'use', insert: 'use ', detail: 'Use a motif or section' },
  ...DYNAMIC_TOKENS.map((value) => ({ label: value, insert: value, detail: 'Dynamic' })),
  ...EXPRESSION_TOKENS.filter((value) => value !== '[free text]').map((value) => ({ label: value, insert: value, detail: 'Expression' })),
  { label: 'cresc.', insert: 'cresc.', detail: 'Crescendo' }, { label: 'dim.', insert: 'dim.', detail: 'Diminuendo' },
]
const notes: Item[] = [
  { label: 'pause', insert: 'pause q', detail: 'Quarter rest' },
  { label: 'rest', insert: 'rest q', detail: 'Quarter rest' },
  { label: 'R', insert: 'R q', detail: 'Quarter rest' },
  ...['C', 'D', 'E', 'F', 'G', 'A', 'B'].map((step) => ({ label: `${step}4`, insert: `${step}4 q`, detail: 'Quarter note' })),
]
const chords: Item[] = ['C', 'Cm', 'Cmaj7', 'Cm7', 'C7', 'Cdim', 'Caug', 'Csus2', 'Csus4', 'Cadd9'].map((value) => ({ label: value, insert: value, detail: 'Chord symbol' }))
const KEY_MODE_VALUES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'].flatMap((root) =>
  ['dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'].map((mode) => `${root}-${mode}`))
const directiveValues: Record<string, string[]> = {
  clef: ['treble', 'violin', 'bass', 'alto', 'tenor'], mode: ['notes', 'chords'],
  time: ['4/4', '3/4', '2/4', '5/4', '6/8', 'common', 'cut'],
  dur: ['q', 'h', 'w', '8', '16', '32', 'quarter', 'half', 'whole', 'eighth', 'sixteenth', 'thirtysecond'], key: ['C', 'G', 'D', 'F', 'Bb', 'Am', 'Dm', 'Em', ...KEY_MODE_VALUES],
}

export function getCompletions(input: string, position: number, mode: InputMode, explicit = false): Completion[] {
  if (findComments(input).some((comment) => position > comment.start && position <= comment.end)) return []
  const before = input.slice(0, position)
  const harmonyPrefix = before.match(/:([A-Ga-g](?:#|b)?[a-zA-Z0-9]*)$/)
  if (harmonyPrefix) {
    const prefix = harmonyPrefix[1] ?? ''
    const root = prefix.match(/^[A-Ga-g](?:#|b)?/)?.[0] ?? 'C'
    const end = position + (input.slice(position).match(/^[a-zA-Z0-9#]*/)?.[0].length ?? 0)
    return chords.map((item) => root + item.label.slice(1))
      .filter((symbol) => symbol.toLowerCase().startsWith(prefix.toLowerCase()))
      .map((symbol) => ({ label: `:${symbol}`, insert: `:${symbol}`, detail: 'Chord symbol', start: position - prefix.length - 1, end }))
  }
  const line = before.slice(before.lastIndexOf('\n') + 1)
  // Free-text expressions and quoted metadata are not StaffScript tokens.
  if ((line.match(/"/g)?.length ?? 0) % 2 || line.lastIndexOf('[') > line.lastIndexOf(']')) return []

  const valueMatch = line.match(/^\s*@([a-z]+)\s*=\s*([\w/#-]*)$/i)
  if (valueMatch) {
    const values = directiveValues[(valueMatch[1] ?? '').toLowerCase()]
    if (!values) return []
    const prefix = valueMatch[2] ?? ''
    const end = position + (input.slice(position).match(/^[\w/#-]*/)?.[0].length ?? 0)
    return values.filter((value) => value.toLowerCase().startsWith(prefix.toLowerCase())).map((value) => ({ label: value, insert: value, detail: `${valueMatch[1]} value`, start: position - prefix.length, end }))
  }

  const prefix = before.match(/@?[\w#.-]*$/)?.[0] ?? ''
  const start = position - prefix.length
  const end = position + (input.slice(position).match(/^[\w#.-]*/)?.[0].length ?? 0)
  const previous = before.slice(0, start)
  const useContext = /\buse\s+$/i.test(previous)
  let items: Item[]
  if (useContext) {
    const names = new Set<string>()
    for (const match of input.matchAll(/^\s*@motif\s+([A-Za-z][\w-]*)\s*=|^\s*@([A-Za-z][\w-]*)\s*=\s*\(|\bsection\s+([A-Za-z][\w-]*)\s*\{/gim)) {
      const name = match[1] ?? match[2] ?? match[3]
      if (name) names.add(name)
    }
    items = [...names].map((name) => ({ label: name, insert: name, detail: 'Defined phrase' }))
  } else if (prefix.startsWith('@')) {
    if (line.slice(0, line.length - prefix.length).trim()) return []
    items = directives.map((item) => item.label === '@mode' ? { ...item, insert: `@mode=${mode}` } : item.label === '@motif' && mode === 'chords' ? { ...item, insert: '@motif phrase = Cmaj7 ; Am7' } : item)
  } else if (/\b(?:[A-Ga-g](?:##|bb|#|b)?\d+|R|rest|pause)\s+$/i.test(previous) && mode === 'notes') {
    items = durations
  } else {
    if (!explicit && prefix.length < 2) return []
    const chordRoot = prefix.match(/^[A-Ga-g](?:#|b)?/)?.[0]
    const matchingChords = chordRoot ? chords.map((item) => ({ ...item, label: chordRoot + item.label.slice(1), insert: chordRoot + item.insert.slice(1) })) : chords
    const availableDirectives = explicit && !prefix && !line.trim()
      ? directives.map((item) => item.label === '@mode' ? { ...item, insert: `@mode=${mode}` } : item.label === '@motif' && mode === 'chords' ? { ...item, insert: '@motif phrase = Cmaj7 ; Am7' } : item)
      : []
    items = [...availableDirectives, ...common, ...(mode === 'notes' ? notes : matchingChords)]
    if (mode === 'chords') {
      items = items.map((item) => item.label === 'section' || item.label === 'repeat'
        ? { ...item, insert: item.insert.replace('C4 q, E4 q, G4 h', 'Cmaj7 ; Am7 ; Dm7 G7 ; Cmaj7') }
        : item)
    }
  }
  if (input[end] === '=') {
    items = items.map((item) => item.label.startsWith('@') && item.label !== '@motif'
      ? { ...item, insert: item.label, cursor: item.label.length } : item)
  }
  return items.filter((item) => item.label.toLowerCase().startsWith(prefix.toLowerCase()))
    .filter((item) => explicit || item.insert.toLowerCase() !== prefix.toLowerCase())
    .slice(0, 8).map((item) => ({ ...item, start, end }))
}
