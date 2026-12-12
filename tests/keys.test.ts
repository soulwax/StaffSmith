import { describe, expect, it } from 'vitest'
import { describeKey, findHeaderKey, setHeaderKey } from '../src/features/editor/headerKey'
import { scoreToMusicXml } from '../src/music/musicxml/scoreToMusicXml'
import { parseScoreInput } from '../src/music/parser'
import { parseKeySignature } from '../src/music/theory/signatures'

function measureXml(xml: string, number: number): string {
  const match = xml.match(new RegExp(`<measure number="${number}">[\\s\\S]*?</measure>`))
  return match?.[0] ?? ''
}

describe('key signature parsing', () => {
  it('accepts unicode sharps and flats', () => {
    expect(parseKeySignature('B♭ minor')?.fifths).toBe(-5)
    expect(parseKeySignature('F♯ major')?.fifths).toBe(6)
    expect(parseKeySignature('E♭ dorian')?.fifths).toBe(-5)
  })

  it('reports tonic and mode, with aliases normalised', () => {
    expect(parseKeySignature('Dm')).toMatchObject({ tonic: 'D', mode: 'minor' })
    expect(parseKeySignature('E-flat mixolydian')).toMatchObject({ tonic: 'Eb', mode: 'mixolydian', fifths: -4 })
    expect(parseKeySignature('A dor')).toMatchObject({ tonic: 'A', mode: 'dorian', fifths: 1 })
    expect(parseKeySignature('-3')?.mode).toBeUndefined()
    expect(parseKeySignature('none')?.mode).toBeUndefined()
  })

  it('rejects tonics that would need more than seven accidentals', () => {
    expect(parseKeySignature('G# major')).toBeNull()
    expect(parseKeySignature('Fb major')).toBeNull()
    expect(parseKeySignature('C# locrian')).not.toBeNull()
    expect(parseKeySignature('D# dorian')).not.toBeNull()
    expect(parseKeySignature('Gb lydian')).not.toBeNull()
    expect(parseKeySignature('Cb lydian')).not.toBeNull()
    expect(parseKeySignature('C# lydian')).toBeNull()
  })
})

describe('key changes inside the music', () => {
  const source = '@key=C\n@dur=q\n\nC4, D4, E4, F4 ;\nG4, A4, B4, C5 ;\n@key=G\nD5, E5, F#5, G5 ;\nA5 w'

  it('treats a @key line after the music as a key change, leaving the header key alone', () => {
    const result = parseScoreInput('notes', source)
    expect(result.ok).toBe(true)
    expect(result.warnings).toEqual([])
    expect(result.value.metadata.keyFifths).toBe(0)

    const changes = result.value.measures.flatMap((measure) => measure.events
      .filter((event) => event.kind === 'direction' && event.directionKind === 'key')
      .map((event) => [measure.index, event.kind === 'direction' ? event.fifths : undefined]))
    expect(changes).toEqual([[2, 1]])
  })

  it('writes the key change into the measure where it takes effect, and only there', () => {
    const result = parseScoreInput('notes', source)
    const xml = scoreToMusicXml(result.value)

    expect(measureXml(xml, 1)).toContain('<fifths>0</fifths>')
    expect(measureXml(xml, 2)).not.toContain('<key>')
    expect(measureXml(xml, 3)).toContain('<fifths>1</fifths>')
    expect(measureXml(xml, 3)).toContain('<mode>major</mode>')
    expect(measureXml(xml, 4)).not.toContain('<key>')
  })

  it('carries a key change that follows music inside a bar over to the next bar', () => {
    const result = parseScoreInput('notes', '@dur=q\nC4, D4 [key:F] E4, F4 ;\nG4 w')
    expect(result.ok).toBe(true)

    const xml = scoreToMusicXml(result.value)
    expect(measureXml(xml, 1)).not.toContain('<fifths>-1</fifths>')
    expect(measureXml(xml, 2)).toContain('<fifths>-1</fifths>')
  })

  it('accepts an inline [key:...] token and modal keys', () => {
    const result = parseScoreInput('notes', '@dur=w\nC4 ; [key:D_dorian] D4 ; [key:Bb-minor] Bb4')
    expect(result.ok).toBe(true)

    const xml = scoreToMusicXml(result.value)
    expect(measureXml(xml, 2)).toContain('<fifths>0</fifths>')
    expect(measureXml(xml, 2)).toContain('<mode>dorian</mode>')
    expect(measureXml(xml, 3)).toContain('<fifths>-5</fifths>')
    expect(measureXml(xml, 3)).toContain('<mode>minor</mode>')
  })

  it('warns about an unknown key in the music instead of silently changing it', () => {
    const result = parseScoreInput('notes', '@dur=w\nC4 ;\n@key=H major\nD4')
    expect(result.warnings.some((warning) => warning.includes('key change was ignored'))).toBe(true)
  })

  it('writes the header mode into the MusicXML key', () => {
    const result = parseScoreInput('notes', '@key=D dorian\nD4 w')
    expect(scoreToMusicXml(result.value)).toContain('<mode>dorian</mode>')

    const numeric = parseScoreInput('notes', '@key=-3\nD4 w')
    expect(scoreToMusicXml(numeric.value)).not.toContain('<mode>')
  })
})

describe('double sharps and flats', () => {
  it('parses and exports them', () => {
    const result = parseScoreInput('notes', '@key=G# minor\n@dur=q\nF##4, Bbb4, G#4, Ab4')
    expect(result.ok).toBe(true)
    expect(result.errors).toEqual([])

    const pitches = result.value.measures.flatMap((measure) => measure.events)
      .flatMap((event) => (event.kind === 'note' ? [[event.pitch.step, event.pitch.alter]] : []))
    expect(pitches).toEqual([['F', 2], ['B', -2], ['G', 1], ['A', -1]])

    const xml = scoreToMusicXml(result.value)
    expect(xml).toContain('<alter>2</alter>')
    expect(xml).toContain('<alter>-2</alter>')
  })
})

describe('header key helpers', () => {
  it('finds the header key but ignores key changes inside the music', () => {
    expect(findHeaderKey('@title="x"\n@key=Dm\nC4')?.value).toBe('Dm')
    expect(findHeaderKey('@title="x"\nC4 ;\n@key=G\nD4')).toBeNull()
  })

  it('replaces an existing header key only', () => {
    expect(setHeaderKey('@key=C\nC4 ;\n@key=G\nD4', 'D dorian')).toBe('@key=D dorian\nC4 ;\n@key=G\nD4')
  })

  it('adds a missing header key after the title-style directives', () => {
    expect(setHeaderKey('@title="x"\n@tempo=90\nC4', 'F lydian')).toBe('@title="x"\n@key=F lydian\n@tempo=90\nC4')
    expect(setHeaderKey('C4 q', 'G major')).toBe('@key=G major\nC4 q')
    expect(setHeaderKey('', 'G major')).toBe('@key=G major')
  })

  it('describes keys for the picker', () => {
    expect(describeKey('E-flat aeolian')).toEqual({ tonic: 'Eb', mode: 'minor' })
    expect(describeKey('D ionian')).toEqual({ tonic: 'D', mode: 'major' })
    expect(describeKey('-2')).toBeNull()
    expect(describeKey(undefined)).toBeNull()
  })
})
