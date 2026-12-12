import { describe, expect, it } from 'vitest'
import { EXAMPLES } from '../src/features/editor/examples'
import { isRhythmicEvent } from '../src/music/model/types'
import { scoreToMusicXml } from '../src/music/musicxml/scoreToMusicXml'
import { parseScoreInput } from '../src/music/parser'
import { getMeasureCapacityUnits, sumMeasureUnits } from '../src/music/theory/duration'

const EXPECTED: Record<string, { measures: number; instrument: string; fifths: number }> = {
  'minuet-of-the-storm': { measures: 16, instrument: 'flute', fifths: 0 },
  'lightning-on-the-sea': { measures: 32, instrument: 'piano', fifths: -5 },
  'mist-over-the-water-garden': { measures: 48, instrument: 'flute', fifths: 2 },
  'lantern-rain': { measures: 48, instrument: 'piano', fifths: -6 },
}

describe('bundled examples', () => {
  it('contains the bundled pieces', () => {
    expect(EXAMPLES.map((example) => example.label)).toEqual([
      'Minuet of the Storm',
      'Lightning on the Sea',
      'Mist Over the Water Garden',
      'Lantern Rain',
    ])
  })

  it.each(EXAMPLES)('$label parses as complete measures and exports its metadata', (example) => {
    const result = parseScoreInput(example.mode, example.input)
    expect(result.errors).toEqual([])
    expect(result.warnings).toEqual([])
    expect(result.value.measures).toHaveLength(EXPECTED[example.id]?.measures)
    if (result.value.leftHand) {
      expect(result.value.leftHand).toHaveLength(result.value.measures.length)
    }
    const capacity = getMeasureCapacityUnits(result.value.metadata.beats, result.value.metadata.beatType)
    for (const measure of [...result.value.measures, ...(result.value.leftHand ?? [])]) {
      expect(sumMeasureUnits(measure.events.filter(isRhythmicEvent).map((event) => event.duration))).toBe(capacity)
    }
    const xml = scoreToMusicXml(result.value)
    expect(xml).toContain(`<work-title>${example.label}</work-title>`)
    expect(xml).toContain(`<part-name>${EXPECTED[example.id]?.instrument}</part-name>`)
    expect(xml).toContain(`<fifths>${EXPECTED[example.id]?.fifths}</fifths>`)
  })
})
