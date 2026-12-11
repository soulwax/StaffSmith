import { describe, expect, it } from 'vitest'
import { getCompletions } from '../src/features/editor/completions'
import { parseScoreInput } from '../src/music/parser'

function find(input: string, position: number, mode: 'notes' | 'chords', label: string, explicit = false) {
  const item = getCompletions(input, position, mode, explicit).find((entry) => entry.label === label)
  expect(item).toBeDefined()
  return item!
}

describe('StaffScript completions', () => {
  it('replaces the full token when the cursor is in its middle', () => {
    const input = '@timex\nC4 q'
    const item = find(input, 3, 'notes', '@time')
    expect(input.slice(0, item.start) + item.insert + input.slice(item.end)).toBe('@time=4/4\nC4 q')
  })

  it('preserves an existing directive value when completing its name', () => {
    const input = '@time=6/8'
    const item = find(input, 3, 'notes', '@time')
    expect(input.slice(0, item.start) + item.insert + input.slice(item.end)).toBe(input)
  })

  it('suggests values for directives and durations after a note', () => {
    expect(find('@clef=b', 7, 'notes', 'bass').insert).toBe('bass')
    expect(find('C4 ', 3, 'notes', '16').insert).toBe('16')
    expect(getCompletions('C4 ', 3, 'chords')).toEqual([])
  })

  it('finds defined motifs and sections after use', () => {
    const source = '@motif call = C4 q\n@answer = ( D4 q )\nsection theme { C4 w }\nuse '
    expect(getCompletions(source, source.length, 'notes').map((item) => item.label)).toEqual(['call', 'answer', 'theme'])
  })

  it('offers chord qualities for the typed root and keeps note suggestions out of chord mode', () => {
    expect(find('F#ma', 4, 'chords', 'F#maj7').insert).toBe('F#maj7')
    expect(getCompletions('pause', 5, 'chords', true).some((item) => item.label === 'pause')).toBe(false)
  })

  it('suppresses suggestions inside free text and quoted values', () => {
    expect(getCompletions('[dol', 4, 'notes', true)).toEqual([])
    expect(getCompletions('@title="sec', 11, 'notes', true)).toEqual([])
  })

  it.each(['notes', 'chords'] as const)('inserts valid common templates in %s mode', (mode) => {
    for (const label of ['section', 'repeat', '@motif']) {
      const prefix = label === '@motif' ? '@mot' : label.slice(0, 3)
      const item = find(prefix, prefix.length, mode, label)
      const source = label === '@motif' ? `${item.insert}\nuse phrase` : item.insert
      expect(parseScoreInput(mode, source).errors, `${mode} ${label}`).toEqual([])
    }
  })
})

describe('harmony completions', () => {
  it('completes chord symbols with their marker in the unified editor', () => {
    const item = getCompletions(':F#ma', 5, 'notes').find((entry) => entry.label === ':F#maj7')
    expect(item).toMatchObject({ insert: ':F#maj7', start: 0, end: 5 })
  })
})
