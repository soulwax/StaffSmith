import { describe, expect, it } from 'vitest'
import { isRhythmicEvent } from '../src/music/model/types'
import { parseScoreInput } from '../src/music/parser'

describe('StaffSmith parser', () => {
  it('parses orchestral expression words, with hyphens standing in for spaces', () => {
    const result = parseScoreInput(
      'notes',
      'arco C4 q, sul-ponticello E4 q, flutter G4 h | pizzicato C5 q, col-legno D5 q | harmon-mute C4 q, una-corda E4 q, bisbigliando G4 q, subito C5 q',
    )

    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])

    const texts = result.value.measures.flatMap((measure) =>
      measure.events
        .filter((event) => event.kind === 'direction' && event.directionKind === 'expression')
        .map((event) => event.text),
    )
    expect(texts).toEqual(['arco', 'sul ponticello', 'flutter', 'pizzicato', 'col legno', 'harmon mute', 'una corda', 'bisbigliando', 'subito'])
  })

  it('parses compact note notation with dynamics, expression text, and hairpins', () => {
    const result = parseScoreInput(
      'notes',
      'mf [dolce] C4 q, E4 q, G4 h | < A4 q B4 q > C5 h',
    )

    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.value.measures).toHaveLength(2)
    expect(result.value.metadata.totalEvents).toBe(10)

    const firstMeasure = result.value.measures[0]
    const secondMeasure = result.value.measures[1]
    expect(firstMeasure?.events.map((event) => event.kind)).toEqual([
      'direction',
      'direction',
      'note',
      'note',
      'note',
    ])
    expect(secondMeasure?.events[0]).toMatchObject({
      kind: 'direction',
      directionKind: 'hairpin',
      value: 'crescendo',
    })
    expect(secondMeasure?.events[3]).toMatchObject({
      kind: 'direction',
      directionKind: 'hairpin',
      value: 'diminuendo',
    })
  })

  it('flags overfull measures so unprintable rhythms do not silently pass', () => {
    const result = parseScoreInput('notes', 'C4 h E4 h G4 q')

    expect(result.ok).toBe(false)
    expect(result.errors[0]?.message).toContain('Measure exceeds 4/4')
  })

  it('parses explicit note-mode rests with durations', () => {
    const result = parseScoreInput('notes', 'C4 h R h | rest w | pause q, C4 q, D4 h')

    expect(result.ok).toBe(true)
    expect(result.value.measures).toHaveLength(3)
    expect(result.value.measures[0]?.events[1]).toMatchObject({
      kind: 'rest',
      duration: 'h',
    })
    expect(result.value.measures[1]?.events[0]).toMatchObject({
      kind: 'rest',
      duration: 'w',
    })
    expect(result.value.measures[2]?.events[0]).toMatchObject({
      kind: 'rest',
      duration: 'q',
    })
  })

  it('parses fast durations and slur parentheses for smooth transitions', () => {
    const result = parseScoreInput('notes', '( C4 8, D4 8, E4 q ) pause q, G4 32, A4 32, B4 16, C5 8')

    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.value.measures).toHaveLength(1)
    expect(result.value.measures[0]?.events[0]).toMatchObject({
      kind: 'note',
      duration: '8',
      slurStart: true,
    })
    expect(result.value.measures[0]?.events[2]).toMatchObject({
      kind: 'note',
      duration: 'q',
      slurStop: true,
    })
    expect(result.value.measures[0]?.events[3]).toMatchObject({
      kind: 'rest',
      duration: 'q',
    })
    expect(result.value.measures[0]?.events[4]).toMatchObject({
      kind: 'note',
      duration: '32',
    })
    expect(result.value.measures[0]?.events[5]).toMatchObject({
      kind: 'note',
      duration: '32',
    })
    expect(result.value.measures[0]?.events[6]).toMatchObject({
      kind: 'note',
      duration: '16',
    })
  })

  it('parses lead-sheet chords and distributes durations inside measures', () => {
    const result = parseScoreInput('chords', 'mf Cmaj7 Am7 | Dm7 G7 Cmaj7')

    expect(result.ok).toBe(true)
    expect(result.value.measures).toHaveLength(2)
    expect(result.warnings).toContain('Chord durations are evenly distributed inside each measure for this MVP.')

    const firstMeasureChords = result.value.measures[0]?.events.filter(isRhythmicEvent)
    const secondMeasureChords = result.value.measures[1]?.events.filter(isRhythmicEvent)

    expect(firstMeasureChords?.map((event) => event.duration)).toEqual(['h', 'h'])
    expect(secondMeasureChords?.map((event) => event.duration)).toEqual(['q', 'q', 'h'])
    expect(firstMeasureChords?.[0]).toMatchObject({
      kind: 'chord',
      symbol: 'Cmaj7',
      harmonyKind: 'major-seventh',
    })
  })

  it('parses StaffScript metadata, default duration, sections, motifs, and repeats', () => {
    const result = parseScoreInput(
      'notes',
      '@version=0.1\n@title="Take 5 for the Flute"\n@composer="Konstantin Kling"\n@instrument=flute\n@tempo=120\n@time=5/4\n@key=Dm\n@dur=q\n\n@motif intro = ( D5, F5, A5 h )\n@fall = > G5, F5, E5, D5\n\nsection intro {\n  mp use intro | use fall, R q\n}\n\nx2 {\n  use intro | pause h, D5 h, R q\n}',
    )

    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.value.metadata).toMatchObject({
      sourceFormat: 'staffscript',
      staffScriptVersion: '0.1',
      title: 'Take 5 for the Flute',
      composer: 'Konstantin Kling',
      instrument: 'flute',
      tempoBpm: 120,
      beats: 5,
      beatType: 4,
      key: 'Dm',
      defaultDuration: 'q',
    })
    expect(result.value.measures).toHaveLength(6)
    expect(result.value.measures[0]?.events[0]).toMatchObject({
      kind: 'direction',
      directionKind: 'section',
      text: 'intro',
    })
    expect(result.value.measures[0]?.events[4]).toMatchObject({
      kind: 'note',
      duration: 'h',
    })
  })

  it('parses optional clef, key signature, and time signature metadata', () => {
    const result = parseScoreInput(
      'notes',
      '@clef=violin\n@key=B-flat minor\n@time=6/8\n@dur=q\n\nC4 q, E4 q, G4 q',
    )

    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])
    expect(result.value.metadata).toMatchObject({
      clef: 'treble',
      key: 'B-flat minor',
      keyFifths: -5,
      beats: 6,
      beatType: 8,
    })
  })

  it('accepts every conventional key signature by name and fifth count', () => {
    const cases = [
      ['Cb', -7],
      ['Gb', -6],
      ['Db', -5],
      ['Ab', -4],
      ['Eb', -3],
      ['Bb', -2],
      ['F', -1],
      ['C', 0],
      ['G', 1],
      ['D', 2],
      ['A', 3],
      ['E', 4],
      ['B', 5],
      ['F#', 6],
      ['C#', 7],
      ['A minor', 0],
      ['D dorian', 0],
      ['D-dorian', 0],
      ['E phrygian', 0],
      ['F lydian', 0],
      ['G mixolydian', 0],
      ['A aeolian', 0],
      ['B locrian', 0],
      ['G dorian', -1],
      ['E-flat dorian', -5],
      ['C lydian', 1],
      ['F# mixolydian', 5],
      ['C phrygian', -4],
      ['A-sharp locrian', 5],
      ['E ionian', 4],
      ['D-sharp minor', 6],
      ['-3', -3],
    ] as const

    for (const [key, fifths] of cases) {
      const result = parseScoreInput('notes', `@key=${key}\nC4 w`)
      expect(result.ok).toBe(true)
      expect(result.value.metadata.keyFifths).toBe(fifths)
    }
  })

  it('reports unsupported StaffScript clefs and key signatures without crashing', () => {
    const result = parseScoreInput('notes', '@clef=ukulele\n@key=H major\nC4 w')

    expect(result.ok).toBe(false)
    expect(result.errors[0]?.message).toContain('@clef must be')
    expect(result.warnings[0]).toContain('Unknown @key')
  })

  it('reports missing and recursive StaffScript motifs', () => {
    const missing = parseScoreInput('notes', 'use missing')
    expect(missing.ok).toBe(false)
    expect(missing.errors[0]?.message).toContain('Unknown motif "missing"')

    const recursive = parseScoreInput('notes', '@motif loop = use loop\nuse loop')
    expect(recursive.ok).toBe(false)
    expect(recursive.errors[0]?.message).toContain('expands recursively')
  })

  it('accepts the StaffScript v0.1 chord subset', () => {
    const result = parseScoreInput(
      'chords',
      '@mode=chords\nC | Cm | Cmaj7 | Cmin7 | C7 | Cm7 | Cdim | Caug | Csus4 | Cadd9 | F#dim | Bbmaj7',
    )

    expect(result.ok).toBe(true)
    expect(result.value.measures).toHaveLength(12)
  })
})

describe('unified harmony', () => {
  it('places chord changes among notes without consuming measure duration', () => {
    const result = parseScoreInput('notes', ':Cmaj7 C4 q E4 q :G7 G4 h | :F#dim R w')
    expect(result.ok).toBe(true)
    expect(result.value.measures[0]?.events.map((event) => event.kind)).toEqual(['harmony', 'note', 'note', 'harmony', 'note'])
    expect(result.value.measures[0]?.events[3]).toMatchObject({ kind: 'harmony', symbol: 'G7' })
    expect(result.value.measures[1]?.events[0]).toMatchObject({ kind: 'harmony', symbol: 'F#dim' })
    expect(result.warnings).toEqual([])
  })

  it('distinguishes a dominant chord from a note in octave seven', () => {
    const result = parseScoreInput('notes', ':C7 C7 w')
    expect(result.ok).toBe(true)
    expect(result.value.measures[0]?.events.map((event) => event.kind)).toEqual(['harmony', 'note'])
  })

  it('preserves legacy chord-only scores and accepts mixed notation in legacy documents', () => {
    expect(parseScoreInput('chords', 'Cmaj7 | G7 | C6').value.measures[2]?.events[0]).toMatchObject({ kind: 'chord', symbol: 'C6' })
    expect(parseScoreInput('chords', '@mode=chords\n:Cmaj7 C4 w').value.measures[0]?.events.map((event) => event.kind)).toEqual(['harmony', 'note'])
  })

  it('reports invalid marked chords', () => {
    const result = parseScoreInput('notes', ':Cnotachord C4 w')
    expect(result.ok).toBe(false)
    expect(result.errors[0]?.message).toContain('Unsupported chord')
  })
})

describe('readable StaffScript syntax', () => {
  it('accepts semicolons without whitespace and preserves legacy bar lines', () => {
    const result = parseScoreInput('notes', ':Cmaj7 C4 w;:G7 G4 w|:F F4 whole')
    expect(result.ok).toBe(true)
    expect(result.value.measures).toHaveLength(3)
    expect(result.value.measures.map((measure) => measure.events[0])).toMatchObject([
      { kind: 'harmony', symbol: 'Cmaj7' }, { kind: 'harmony', symbol: 'G7' }, { kind: 'harmony', symbol: 'F' },
    ])
  })

  it('supports named durations and default duration across notes and rests', () => {
    const result = parseScoreInput('notes', '@dur=quarter\nC4 D4 E4 half; R whole; C4 eighth D4 eighth E4 quarter F4 half')
    expect(result.ok).toBe(true)
    expect(result.value.metadata.defaultDuration).toBe('q')
    expect(result.value.measures[0]?.events.filter(isRhythmicEvent).map((event) => event.duration)).toEqual(['q', 'q', 'h'])
    expect(result.value.measures[1]?.events[0]).toMatchObject({ kind: 'rest', duration: 'w' })
    expect(result.value.measures[2]?.events.filter(isRhythmicEvent).map((event) => event.duration)).toEqual(['8', '8', 'q', 'h'])
  })

  it('accepts semicolons in legacy chord projects, sections, motifs and repeats', () => {
    const legacy = parseScoreInput('chords', 'Cmaj7;G7')
    expect(legacy.ok).toBe(true)
    expect(legacy.value.measures).toHaveLength(2)
    const structured = parseScoreInput('notes', '@motif phrase = C4 w; D4 w\nrepeat 2 { use phrase }')
    expect(structured.ok).toBe(true)
    expect(structured.value.measures).toHaveLength(4)
  })

  it('keeps semicolons within expression text intact', () => {
    const result = parseScoreInput('notes', '[soft; airy] C4 whole')
    expect(result.ok).toBe(true)
    expect(result.value.measures[0]?.events[0]).toMatchObject({ text: 'soft; airy' })
  })
})

describe('comments', () => {
  it('ignores // line comments and /* block */ comments', () => {
    const plain = parseScoreInput('notes', '@time=4/4\n@dur=q\nC4 D4 E4 F4 ;\nG4 w')
    const commented = parseScoreInput('notes', '// intro\n@time=4/4 // meter\n@dur=q\nC4 D4 /* skip E4 */ E4 F4 ; // bar one\n/* multi\nline */ G4 w')
    expect(commented.errors).toEqual([])
    expect(commented.value.measures).toEqual(plain.value.measures)
  })

  it('keeps comment markers inside quotes and brackets', () => {
    const result = parseScoreInput('notes', '@title="Live // Lunch"\n@dur=w\n[sul pont. // bridge] C4')
    expect(result.errors).toEqual([])
    expect(result.value.metadata.title).toBe('Live // Lunch')
  })

  it('keeps error positions aligned with the original text', () => {
    const result = parseScoreInput('notes', '// comment first\nC4 q Zz9')
    expect(result.ok).toBe(false)
    expect(result.errors[0]?.line).toBe(2)
  })

  it('does not treat a commented-out left block as a second staff', () => {
    const result = parseScoreInput('notes', '@dur=w\nC4 // left { C3 }\n')
    expect(result.value.leftHand).toBeUndefined()
  })
})
