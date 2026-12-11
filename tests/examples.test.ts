import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../src/features/editor/examples'
import { isRhythmicEvent } from '../src/music/model/types'
import { scoreToMusicXml } from '../src/music/musicxml/scoreToMusicXml'
import { parseScoreInput } from '../src/music/parser'
import { getMeasureCapacityUnits, sumMeasureUnits } from '../src/music/theory/duration'

describe('bundled examples', () => {
  it('contains the two requested pieces', () => {
    expect(EXAMPLES.map((example) => example.label)).toEqual(['Minuet of the Storm', 'Lightning on the Sea'])
  })

  it.each(EXAMPLES)('$label parses as complete measures and exports its metadata', (example) => {
    const result = parseScoreInput(example.mode, example.input)
    expect(result.errors).toEqual([])
    expect(result.warnings).toEqual([])
    expect(result.value.measures).toHaveLength(example.id === 'lightning-on-the-sea' ? 32 : 16)
    if (result.value.leftHand) {
      expect(result.value.leftHand).toHaveLength(result.value.measures.length)
    }
    const capacity = getMeasureCapacityUnits(result.value.metadata.beats, result.value.metadata.beatType)
    for (const measure of [...result.value.measures, ...(result.value.leftHand ?? [])]) {
      expect(sumMeasureUnits(measure.events.filter(isRhythmicEvent).map((event) => event.duration))).toBe(capacity)
    }
    const xml = scoreToMusicXml(result.value)
    expect(xml).toContain(`<work-title>${example.label}</work-title>`)
    expect(xml).toContain(`<part-name>${example.id === 'minuet-of-the-storm' ? 'flute' : 'piano'}</part-name>`)
    expect(xml).toContain(example.id === 'minuet-of-the-storm' ? '<fifths>0</fifths>' : '<fifths>-5</fifths>')
  })
})
