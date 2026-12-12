export type InputMode = 'notes' | 'chords'

export type DurationSymbol = 'w' | 'h' | 'q' | '8' | '16' | '32'

export type StaffClef = 'treble' | 'bass' | 'alto' | 'tenor'

export type MusicXmlNoteType = 'whole' | 'half' | 'quarter' | 'eighth' | '16th' | '32nd'

export type HarmonyKind =
  | 'major'
  | 'minor'
  | 'major-seventh'
  | 'minor-seventh'
  | 'dominant'
  | 'diminished'
  | 'augmented'
  | 'suspended-second'
  | 'suspended-fourth'

export interface NotePitch {
  step: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
  alter: -2 | -1 | 0 | 1 | 2
  octave: number
  scientific: string
}

export interface NoteEvent {
  id: string
  kind: 'note'
  pitch: NotePitch
  duration: DurationSymbol
  slurStart?: boolean
  slurStop?: boolean
}

export interface RestEvent {
  id: string
  kind: 'rest'
  duration: DurationSymbol
}

export interface ChordEvent {
  id: string
  kind: 'chord'
  symbol: string
  duration: DurationSymbol
  root: NotePitch
  helperPitch: NotePitch
  harmonyKind: HarmonyKind
  tones: string[]
}

export interface HarmonyEvent extends Omit<ChordEvent, 'kind' | 'duration'> {
  kind: 'harmony'
}

export type DirectionKind = 'dynamic' | 'expression' | 'hairpin' | 'section' | 'key'

export interface DirectionEvent {
  id: string
  kind: 'direction'
  directionKind: DirectionKind
  text: string
  value?: 'crescendo' | 'diminuendo'
  /** For `key` directions: the new key signature as a fifths count (negative = flats). */
  fifths?: number
  /** For `key` directions: the mode name, as MusicXML spells it. */
  keyMode?: string
}

export type RhythmEvent = NoteEvent | RestEvent | ChordEvent

export type ScoreEvent = RhythmEvent | DirectionEvent | HarmonyEvent

export function isRhythmicEvent(event: ScoreEvent): event is RhythmEvent {
  return event.kind === 'note' || event.kind === 'rest' || event.kind === 'chord'
}

export interface Measure {
  index: number
  events: ScoreEvent[]
}

export interface Score {
  metadata: {
    title: string
    mode: InputMode
    divisions: number
    beats: number
    beatType: number
    totalEvents: number
    sourceFormat?: 'staffscript'
    staffScriptVersion?: string
    composer?: string
    instrument?: string
    key?: string
    keyFifths?: number
    keyMode?: string
    clef?: StaffClef
    defaultDuration?: DurationSymbol
    tempoBpm?: number
    unknown?: Record<string, string>
  }
  measures: Measure[]
  /** Optional second (bass-clef) staff, written as a `left { ... }` block. */
  leftHand?: Measure[]
}

export interface ParseError {
  message: string
  index: number
  line: number
  column: number
  token?: string
}

export interface ParseResult<T> {
  ok: boolean
  value: T
  errors: ParseError[]
  warnings: string[]
}
