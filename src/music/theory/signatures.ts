import type { Score, StaffClef } from '../model/types'

export type ParsedKeySignature = {
  label: string
  fifths: number
  /** Tonic such as `Bb` or `F#`; absent for numeric and "no key" values. */
  tonic?: string
  /** Mode name as MusicXML spells it (`major`, `minor`, `dorian`, ...); absent for numeric and "no key" values. */
  mode?: string
}

/** Tonics offered by the key picker, in circle-of-fifths-friendly spelling. */
export const KEY_TONICS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const

/** Modes offered by the key picker (aeolian and ionian are accepted in scripts as aliases of minor and major). */
export const KEY_MODES = ['major', 'minor', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'] as const

export type ParsedTimeSignature = Pick<Score['metadata'], 'beats' | 'beatType'>

// Position of each natural letter's major key on the circle of fifths (C major = 0).
const MAJOR_LETTER_FIFTHS: Record<string, number> = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 }

// How many fifths a mode sits from the major key on the same tonic.
const MODE_FIFTHS_OFFSET: Record<string, number> = {
  major: 0,
  ionian: 0,
  dorian: -2,
  phrygian: -4,
  lydian: 1,
  mixolydian: -1,
  minor: -3,
  aeolian: -3,
  locrian: -5,
}

const MODE_ALIASES: Record<string, string> = {
  maj: 'major',
  ion: 'ionian',
  dor: 'dorian',
  phryg: 'phrygian',
  phr: 'phrygian',
  lyd: 'lydian',
  mixo: 'mixolydian',
  mix: 'mixolydian',
  min: 'minor',
  m: 'minor',
  aeo: 'aeolian',
  loc: 'locrian',
}

const CLEF_ALIASES: Record<string, StaffClef> = {
  treble: 'treble',
  violin: 'treble',
  'violin-clef': 'treble',
  g: 'treble',
  g2: 'treble',
  'g-clef': 'treble',
  'g-clef-2': 'treble',
  bass: 'bass',
  f: 'bass',
  f4: 'bass',
  'f-clef': 'bass',
  'f-clef-4': 'bass',
  alto: 'alto',
  c3: 'alto',
  'c-clef': 'alto',
  'c-clef-3': 'alto',
  tenor: 'tenor',
  c4: 'tenor',
  'c-clef-4': 'tenor',
}

export function parseClef(value: string): StaffClef | null {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-')

  return CLEF_ALIASES[normalized] ?? null
}

export function parseKeySignature(value: string): ParsedKeySignature | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  const numericFifths = Number(trimmed)
  if (Number.isInteger(numericFifths) && numericFifths >= -7 && numericFifths <= 7) {
    return {
      label: trimmed,
      fifths: numericFifths,
    }
  }

  const normalized = trimmed
    .replace(/♯/g, '#')
    .replace(/♭/g, 'b')
    .replace(/-/g, ' ')
    .replace(/\bflat\b/gi, 'b')
    .replace(/\bsharp\b/gi, '#')
    .replace(/\s+/g, ' ')
    .trim()

  if (/^(none|open|atonal|no key|no signature)$/i.test(normalized)) {
    return {
      label: trimmed,
      fifths: 0,
    }
  }

  const compact = normalized.replace(/\s+/g, '')
  const match = compact.match(/^([A-Ga-g])(#|b)?([a-z]+)?$/i)
  if (!match) {
    return null
  }

  const letter = match[1]?.toUpperCase() ?? ''
  const accidental = match[2] === '#' ? 1 : match[2] ? -1 : 0
  const suffix = match[3]?.toLowerCase() ?? 'major'
  const mode = MODE_ALIASES[suffix] ?? suffix
  const offset = MODE_FIFTHS_OFFSET[mode]
  const letterFifths = MAJOR_LETTER_FIFTHS[letter]
  if (offset === undefined || letterFifths === undefined) {
    return null
  }

  // Each sharp on the tonic moves seven fifths clockwise, each flat seven back.
  const fifths = letterFifths + accidental * 7 + offset
  return fifths >= -7 && fifths <= 7
    ? { label: trimmed, fifths, tonic: `${letter}${match[2] === '#' ? '#' : match[2] ? 'b' : ''}`, mode }
    : null
}

export function parseTimeSignature(value: string): ParsedTimeSignature | null {
  const normalized = value.trim().toLowerCase()
  if (normalized === 'common' || normalized === 'c') {
    return { beats: 4, beatType: 4 }
  }

  if (normalized === 'cut' || normalized === 'cut-common' || normalized === 'alla breve' || normalized === 'alla-breve') {
    return { beats: 2, beatType: 2 }
  }

  const time = normalized.match(/^(\d+)\/(\d+)$/)
  const beats = Number.parseInt(time?.[1] ?? '', 10)
  const beatType = Number.parseInt(time?.[2] ?? '', 10)
  const supportedBeatTypes = new Set([1, 2, 4, 8, 16, 32])

  return Number.isInteger(beats)
    && beats > 0
    && beats <= 64
    && Number.isInteger(beatType)
    && supportedBeatTypes.has(beatType)
    ? { beats, beatType }
    : null
}
