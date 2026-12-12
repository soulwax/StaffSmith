import type { InputMode, ParseResult, Score } from '../model/types'
import { parseChordInput } from './chordParser'
import { parseNoteInput } from './noteParser'
import { stripComments } from './comments'
import { findMatchingBrace, prepareStaffScript } from './staffScript'

const LEFT_BLOCK_RE = /(^|[\s;|}])left\s*\{/i

/** Splits a top-level `left { ... }` block (the left-hand staff) away from the main input. */
function splitLeftHand(input: string): { main: string; left?: string } {
  const match = LEFT_BLOCK_RE.exec(input)
  if (!match) {
    return { main: input }
  }

  const open = match.index + match[0].length - 1
  const close = findMatchingBrace(input, open)
  if (close === -1) {
    return { main: input }
  }

  const directives = input.split(/\r?\n/).filter((line) => line.trim().startsWith('@')).join('\n')
  const body = input.slice(open + 1, close)
  const start = match.index + match[1]!.length
  return {
    main: `${input.slice(0, start)}${' '.repeat(close + 1 - start)}${input.slice(close + 1)}`,
    left: `${directives}\n${body}`,
  }
}

export function parseScoreInput(mode: InputMode, rawInput: string): ParseResult<Score> {
  // Comments are blanked, not removed, so error offsets still point at the text the user typed.
  const input = stripComments(rawInput)
  const { main, left } = splitLeftHand(input)
  const result = parseSingleStaff(mode, main)
  if (left !== undefined) {
    const leftResult = parseSingleStaff(mode, left)
    result.errors.push(...leftResult.errors.map((error) => ({ ...error, message: `Left hand: ${error.message}` })))
    result.warnings.push(...leftResult.warnings)
    result.value.leftHand = leftResult.value.measures
    if (leftResult.value.measures.length !== result.value.measures.length) {
      result.warnings.push(`Left hand has ${leftResult.value.measures.length} measures but the right hand has ${result.value.measures.length}; the shorter staff is padded with rests.`)
    }
    result.ok = result.errors.length === 0
  }

  return result
}

function parseSingleStaff(mode: InputMode, input: string): ParseResult<Score> {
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
