import type { InputMode, ParseResult, Score } from '../model/types'
import { parseChordInput } from './chordParser'
import { parseNoteInput } from './noteParser'
import { prepareStaffScript } from './staffScript'

export function parseScoreInput(mode: InputMode, input: string): ParseResult<Score> {
  const staffScript = prepareStaffScript(input)
  const activeMode = staffScript.mode ?? mode
  const parserOptions = {
    ...(staffScript.defaultDuration !== undefined ? { defaultDuration: staffScript.defaultDuration } : {}),
    ...(staffScript.metadata.beats !== undefined ? { beats: staffScript.metadata.beats } : {}),
    ...(staffScript.metadata.beatType !== undefined ? { beatType: staffScript.metadata.beatType } : {}),
  }
  // Legacy chord-only projects retain their original timed chord playback and engraving.
  // A colon-prefixed harmony opts a legacy document into the unified syntax.
  const mixedNotation = /:[A-Ga-g]/.test(staffScript.input)
  const result = activeMode === 'chords' && !mixedNotation
    ? parseChordInput(staffScript.input, parserOptions)
    : parseNoteInput(staffScript.input, parserOptions)

  result.errors.unshift(...staffScript.errors)
  result.warnings.unshift(...staffScript.warnings)
  if (activeMode === 'chords' && mixedNotation) {
    result.warnings.push('This legacy chord document now uses mixed notation: chord symbols no longer add duration. Add notes or rests for timing.')
  }
  result.ok = result.errors.length === 0
  result.value.metadata = {
    ...result.value.metadata,
    ...staffScript.metadata,
    mode: activeMode,
    totalEvents: result.value.metadata.totalEvents,
  }

  return result
}
