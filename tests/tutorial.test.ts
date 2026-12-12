import { describe, expect, it } from 'vitest'
import {
  CHORD_MISTAKES,
  CHORD_SPELLINGS,
  ERROR_GUIDE,
  LESSONS,
  NOT_SUPPORTED,
} from '../src/features/help/tutorialContent'
import { scoreToMusicXml } from '../src/music/musicxml/scoreToMusicXml'
import { parseScoreInput } from '../src/music/parser'

const parse = (source: string) => parseScoreInput('notes', source)

/** Step, accidental and octave of every note in a rendered measure, e.g. "C4 E4 G4". */
function pitchesInMeasure(xml: string, number: number): string {
  const measure = xml.match(new RegExp(`<measure number="${number}">([\\s\\S]*?)</measure>`))?.[1] ?? ''
  return [...measure.matchAll(/<step>(\w)<\/step>\s*(?:<alter>(-?\d)<\/alter>)?\s*<octave>(\d)<\/octave>/g)]
    .map((m) => `${m[1]}${m[2] === '1' ? '#' : m[2] === '-1' ? 'b' : ''}${m[3]}`)
    .join(' ')
}

describe('tutorial lessons', () => {
  it('has unique lesson ids', () => {
    const ids = LESSONS.map((lesson) => lesson.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  for (const lesson of LESSONS) {
    it(`"${lesson.title}" example parses cleanly and exports MusicXML`, () => {
      const result = parse(lesson.source)
      expect(result.errors).toEqual([])
      expect(result.ok).toBe(true)
      if (lesson.complete !== false) {
        expect(result.warnings).toEqual([])
      }
      expect(scoreToMusicXml(result.value)).toContain('<score-partwise')
    })
  }

  it('the two-hand examples have the same number of bars in both hands', () => {
    for (const id of ['left-hand', 'left-hand-patterns', 'whole-piece']) {
      const result = parse(LESSONS.find((lesson) => lesson.id === id)?.source ?? '')
      expect(result.value.leftHand?.length).toBe(result.value.measures.length)
    }
  })
})

describe('tutorial chord reference', () => {
  for (const group of CHORD_SPELLINGS) {
    for (const symbol of group.symbols) {
      it(`:${symbol} is accepted`, () => {
        const result = parse(`@dur=w\n:${symbol} C4`)
        expect(result.errors).toEqual([])
      })
    }
  }

  for (const mistake of CHORD_MISTAKES) {
    it(`:${mistake.wrong} fails and :${mistake.right} works`, () => {
      expect(parse(`@dur=w\n:${mistake.wrong} C4`).errors.length).toBeGreaterThan(0)
      expect(parse(`@dur=w\n:${mistake.right} C4`).errors).toEqual([])
    })
  }
})

describe('tutorial "not supported yet" list', () => {
  for (const entry of NOT_SUPPORTED) {
    it(`${entry.feature} are rejected`, () => {
      expect(parse(entry.snippet).ok).toBe(false)
    })
  }
})

describe('tutorial error guide', () => {
  const triggers: Record<string, string> = {
    'Measure exceeds 4/4. Add a bar separator (;) or shorten durations.': 'C4 h, D4, E4 q, F4 q',
    '1 measure(s) are rhythmically incomplete and will be padded with rests in MusicXML.': 'C4 q, D4 q',
    'Expected a note like C4, a rest, or a chord like :Cmaj7.': 'C4 q.',
    'Duration token must follow a note or rest.': 'C4, q',
    'Unsupported chord symbol after :. Try :Cmaj7 or :G7.': ':Cxyz C4',
    'Slur start must be closed with ).': '( C4 q, D4 q',
    'Unknown @key "H major"; MusicXML will use no key signature.': '@key=H major\nC4 w',
    'Left hand has 2 measures but the right hand has 3; the shorter staff is padded with rests.': '@dur=w\nC5 ; C5 ; C5\nleft { C3 ; C3 }',
    'Left hand: Unknown motif "theme".': 'section theme { C5 w }\nuse theme\nleft { use theme }',
  }

  it('documents every trigger and no other message', () => {
    expect(Object.keys(triggers).sort()).toEqual(ERROR_GUIDE.map((entry) => entry.message).sort())
  })

  for (const [message, source] of Object.entries(triggers)) {
    it(`"${message}" is what the parser says`, () => {
      const result = parse(source)
      const everything = [...result.errors.map((error) => error.message), ...result.warnings]
      expect(everything).toContain(message)
    })
  }
})

describe('tutorial quirk claims', () => {
  it('a duration applies to one note only; the next note gets @dur', () => {
    const result = parse('@dur=q\nG4 h, E4 ;')
    const durations = result.value.measures[0]?.events.map((event) => (event.kind === 'note' ? event.duration : event.kind))
    expect(durations).toEqual(['h', 'q'])
  })

  it('a bare letter is read as a chord symbol, not a note', () => {
    const kinds = parse('@dur=w\nC C4').value.measures[0]?.events.map((event) => event.kind)
    expect(kinds).toEqual(['harmony', 'note'])
  })

  it('the key signature does not change the notes: F5 in D major stays natural', () => {
    const result = parse('@key=D major\n@dur=w\nF5 ; F#5')
    const alters = result.value.measures.map((measure) => measure.events.find((event) => event.kind === 'note'))
      .map((event) => (event?.kind === 'note' ? event.pitch.alter : null))
    expect(alters).toEqual([0, 1])
    expect(result.value.metadata.keyFifths).toBe(2)
  })

  it('a @time line in the middle changes the whole piece, not just later bars', () => {
    const result = parse('@time=4/4\n@dur=q\nC4, D4, E4, F4 ;\n@time=3/4\nG4, A4, B4')
    expect(result.ok).toBe(false)
    expect(result.errors[0]?.message).toContain('Measure exceeds 3/4')
  })

  it('repeat copies the bars and draws no repeat signs', () => {
    const result = parse('@dur=w\nx2 { C4 }')
    expect(result.value.measures).toHaveLength(2)
    expect(scoreToMusicXml(result.value)).not.toContain('<repeat')
  })

  it('parentheses around a motif slur every use of it; without them there is no slur', () => {
    const slurred = parse('@m = ( C4 q, D4 q )\nuse m ;').value.measures[0]?.events
    const plain = parse('@m = C4 q, D4 q\nuse m ;').value.measures[0]?.events
    expect(slurred?.some((event) => event.kind === 'note' && event.slurStart)).toBe(true)
    expect(plain?.some((event) => event.kind === 'note' && event.slurStart)).toBe(false)
  })

  it('a chord symbol takes no time; a :: voiced chord does', () => {
    const symbol = parse('@dur=q\n:Cmaj7 C4 q ;').value.measures[0]?.events
    expect(symbol?.map((event) => event.kind)).toEqual(['harmony', 'note'])
    const voiced = parse('@dur=q\n::Cmaj7 h ;').value.measures[0]?.events
    expect(voiced?.[0]).toMatchObject({ kind: 'chord', duration: 'h' })
  })

  it('voiced chords stack upward from octave 4, and slash chords invert', () => {
    const xml = scoreToMusicXml(parse('@dur=w\n::C13 ; ::C/E').value)
    expect(pitchesInMeasure(xml, 1)).toBe('C4 E4 G4 Bb4 D5 A5')
    expect(pitchesInMeasure(xml, 2)).toBe('E4 G4 C5')
  })

  it('left-hand :: chords stack from octave 3 and left-hand chord symbols are not printed', () => {
    const xml = scoreToMusicXml(parse('@dur=q\n:Cmaj7 C5 w\nleft { ::Cmaj7 w }').value)
    expect(xml.match(/<harmony>/g)).toHaveLength(1)
    expect(pitchesInMeasure(xml, 1)).toBe('C5 C3 E3 G3 B3')

    const symbolOnly = scoreToMusicXml(parse('@dur=q\nC5 w\nleft { :Cmaj7 C3 w }').value)
    expect(symbolOnly).not.toContain('<harmony>')
  })

  it('the left staff is bass clef whatever @clef says', () => {
    const xml = scoreToMusicXml(parse('@clef=treble\n@dur=w\nC5\nleft { C3 }').value)
    expect(xml).toMatch(/<clef number="2">\s*<sign>F<\/sign>\s*<line>4<\/line>/)
  })

  it('@motif phrases and x2 work in the left hand; section names do not', () => {
    const shared = parse('@m = C3 q, G3 q, E3 h\nC5 w ; C5 w\nleft { use m ; use m }')
    expect(shared.errors).toEqual([])
    const repeated = parse('@dur=h\nC5 w ; C5 w\nleft { x2 { C3 h, G3 h } }')
    expect(repeated.errors).toEqual([])
    expect(repeated.value.leftHand).toHaveLength(2)
    const section = parse('section a { C5 w }\nuse a\nleft { use a }')
    expect(section.errors.some((error) => error.message.includes('Unknown motif "a"'))).toBe(true)
  })

  it('a key change applies to both hands', () => {
    const xml = scoreToMusicXml(parse('@key=C\n@dur=w\nC5 ;\n@key=G\nD5\nleft { C3 ; D3 }').value)
    expect(xml.match(/<fifths>-?\d<\/fifths>/g)).toEqual(['<fifths>0</fifths>', '<fifths>1</fifths>'])
  })

  it('A minor keeps the raised seventh as an explicit accidental', () => {
    const result = parse(LESSONS.find((lesson) => lesson.id === 'whole-piece')?.source ?? '')
    expect(result.value.metadata.keyFifths).toBe(0)
    const xml = scoreToMusicXml(result.value)
    expect(pitchesInMeasure(xml, 2)).toContain('G#4')
  })
})
