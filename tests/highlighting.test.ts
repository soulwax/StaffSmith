import { describe, expect, it } from 'vitest'
import { highlightNotation, highlightStaffScript } from '../src/features/editor/highlighting'

function tokens(source: string) {
  return highlightNotation(source).map(({ start, end, className }) => [source.slice(start, end), className])
}

describe('notation highlighting', () => {
  it('colors pitches by letter across octaves and accidentals', () => {
    expect(tokens('C4 q, C#5 8, Db3 h | E4, F4, G4, A4, Bb4')).toEqual([
      ['C4', 'notation-note notation-note--c'], ['C#5', 'notation-note notation-note--c'],
      ['Db3', 'notation-note notation-note--d'], ['E4', 'notation-note notation-note--e'],
      ['F4', 'notation-note notation-note--f'], ['G4', 'notation-note notation-note--g'],
      ['A4', 'notation-note notation-note--a'], ['Bb4', 'notation-note notation-note--b'],
    ])
  })
  it('colors chord qualities by metal, including explicit chords', () => {
    expect(tokens(':Cmaj7 Am7 :D7 :F#dim')).toEqual([
      [':Cmaj7', 'notation-chord notation-chord--gold'], ['Am7', 'notation-chord notation-chord--silver'],
      [':D7', 'notation-chord notation-chord--copper'], [':F#dim', 'notation-chord notation-chord--steel'],
    ])
  })
  it('does not color metadata, labels, dynamics, rests, or partial tokens', () => {
    const source = '@title="C4 A7"\n@key=Dm\nsection A { [C4 A7] f C4 q, pause h }\nuse A\n:CmajXYZ\n'
    expect(tokens(source)).toEqual([['C4', 'notation-note notation-note--c']])
  })
  it('colors notes and chords in motif definitions and after tempo', () => {
    expect(tokens('@motif A = ( D5 q, :G7 )\n@echo = E4 h\n@tempo=120 C4 q')).toEqual([
      ['D5', 'notation-note notation-note--d'], [':G7', 'notation-chord notation-chord--copper'],
      ['E4', 'notation-note notation-note--e'], ['C4', 'notation-note notation-note--c'],
    ])
  })
})

describe('semicolon bars', () => {
  it('highlights adjacent notes and chord symbols on each side of a semicolon', () => {
    const input = ':Cmaj7 C4;:G7 G4'
    const tokens = highlightNotation(input).map(({ start, end }) => input.slice(start, end))
    expect(tokens).toEqual([':Cmaj7', 'C4', ':G7', 'G4'])
  })
})

describe('full StaffScript highlighting', () => {
  const classes = (source: string) => highlightStaffScript(source).map(({ start, end, className }) => [source.slice(start, end), className])

  it('tags directives, values, keywords, names and brackets', () => {
    expect(classes('@title="Hi"\n@key=Dm\nsection A {\n  use A\n}')).toEqual([
      ['@title', 'ss-directive'], ['"Hi"', 'ss-string'],
      ['@key', 'ss-directive'], ['Dm', 'ss-value'],
      ['section', 'ss-keyword'], ['A', 'ss-name'], ['{', 'ss-bracket'],
      ['use', 'ss-keyword'], ['A', 'ss-name'], ['}', 'ss-bracket'],
    ])
  })

  it('tags durations only after notes and rests, plus dynamics, hairpins, bars and expressions', () => {
    expect(classes('mf C4 q ; R 8 < D4 h [warm] >')).toEqual([
      ['mf', 'ss-dynamic'], ['C4', 'notation-note notation-note--c'], ['q', 'ss-duration'], [';', 'ss-bar'],
      ['R', 'ss-rest'], ['8', 'ss-duration'], ['<', 'ss-hairpin'],
      ['D4', 'notation-note notation-note--d'], ['h', 'ss-duration'], ['[warm]', 'ss-expression'], ['>', 'ss-hairpin'],
    ])
  })

  it('marks voiced chords and the left-hand keyword', () => {
    expect(classes('left { ::Cmaj7 h }')).toEqual([
      ['left', 'ss-keyword'], ['{', 'ss-bracket'],
      ['::', 'ss-voiced'], ['Cmaj7', 'notation-chord notation-chord--gold'], ['h', 'ss-duration'], ['}', 'ss-bracket'],
    ])
  })

  it('names motifs and keeps their body highlighted', () => {
    expect(classes('@motif call = ( D5 q )\n@echo = ( E4 h )')).toEqual([
      ['@motif', 'ss-directive'], ['call', 'ss-name'], ['(', 'ss-bracket'],
      ['D5', 'notation-note notation-note--d'], ['q', 'ss-duration'], [')', 'ss-bracket'],
      ['@echo', 'ss-name'], ['(', 'ss-bracket'], ['E4', 'notation-note notation-note--e'], ['h', 'ss-duration'], [')', 'ss-bracket'],
    ])
  })
})

describe('comment highlighting', () => {
  it('colors comments as a single token and never colors notes inside them', () => {
    const source = 'C4 q // E4 q\n/* G4 */ D4 h'
    const tokens = highlightStaffScript(source).map(({ start, end, className }) => [source.slice(start, end), className])
    expect(tokens).toContainEqual(['// E4 q', 'ss-comment'])
    expect(tokens).toContainEqual(['/* G4 */', 'ss-comment'])
    expect(tokens.filter(([, className]) => String(className).startsWith('notation-note')).map(([text]) => text)).toEqual(['C4', 'D4'])
  })
})
