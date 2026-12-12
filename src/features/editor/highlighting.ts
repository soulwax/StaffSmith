import { findComments, stripComments } from '../../music/parser/comments'
import { parseDirectionToken } from '../../music/parser/notation'
import { parseChordSymbol } from '../../music/theory/chords'
import { parseDuration } from '../../music/theory/duration'
import { parseScientificPitch } from '../../music/theory/pitch'

export type HighlightedToken = {
  start: number
  end: number
  className: string
}

const METADATA = new Set(['version', 'title', 'composer', 'instrument', 'clef', 'tempo', 'time', 'key', 'mode', 'dur'])
const TOKEN_PATTERN = /\[[^\]\n]*(?:\]|$)|"[^"\n]*(?:"|$)|[^\s|;,(){}]+|[|;,(){}]/g

/** Locate notation without changing source text or interpreting labels as music. */
export function highlightNotation(source: string): HighlightedToken[] {
  const input = stripComments(source)
  const highlights: HighlightedToken[] = []
  let offset = 0
  let expectName = false

  for (const line of input.split('\n')) {
    let bodyStart = 0
    const assignment = line.match(/^\s*@([A-Za-z][\w-]*)\s*=\s*/)
    const motif = line.match(/^\s*@motif\s+[A-Za-z][\w-]*\s*=\s*/i)
    if (motif) {
      bodyStart = motif[0].length
    } else if (assignment) {
      const key = (assignment[1] ?? '').toLowerCase()
      if (METADATA.has(key)) {
        // @tempo uniquely permits notation after its numeric value.
        const tempo = key === 'tempo' ? line.match(/^\s*@tempo\s*=\s*\d+\s+/i) : null
        if (!tempo) { offset += line.length + 1; continue }
        bodyStart = tempo[0].length
      } else {
        bodyStart = assignment[0].length
      }
    } else if (/^\s*@/.test(line)) {
      offset += line.length + 1
      continue
    }

    for (const match of line.slice(bodyStart).matchAll(TOKEN_PATTERN)) {
      const token = match[0]
      if (/^(section|use)$/i.test(token)) { expectName = true; continue }
      if (expectName) { expectName = false; continue }
      if (token.startsWith('[') || token.startsWith('"') || token.startsWith('@')) continue
      const explicitChord = token.startsWith(':')
      const pitch = explicitChord ? null : parseScientificPitch(token)
      let className: string | null = pitch ? `notation-note notation-note--${pitch.step.toLowerCase()}` : null
      if (!pitch && (explicitChord || !parseDirectionToken(token, 'highlight'))) {
        const chord = parseChordSymbol(explicitChord ? token.replace(/^:+/, '') : token)
        if (chord) {
          const quality = chord.harmonyKind
          const metal = quality === 'minor' || quality === 'minor-seventh' ? 'silver'
            : quality === 'dominant' ? 'copper'
              : quality === 'diminished' || quality === 'augmented' || quality.startsWith('suspended') ? 'steel'
                : 'gold'
          className = `notation-chord notation-chord--${metal}`
        }
      }
      if (className) {
        const start = offset + bodyStart + (match.index ?? 0)
        highlights.push({ start, end: start + token.length, className })
      }
    }
    offset += line.length + 1
  }
  return highlights
}


/** Class used for a pitch or chord token, or null when the token is neither. */
function pitchOrChordClass(token: string): string | null {
  const explicitChord = token.startsWith(':')
  const pitch = explicitChord ? null : parseScientificPitch(token)
  if (pitch) return `notation-note notation-note--${pitch.step.toLowerCase()}`
  if (explicitChord || !parseDirectionToken(token, 'highlight')) {
    const chord = parseChordSymbol(token.replace(/^:+/, ''))
    if (chord) {
      const quality = chord.harmonyKind
      const metal = quality === 'minor' || quality === 'minor-seventh' ? 'silver'
        : quality === 'dominant' ? 'copper'
          : quality === 'diminished' || quality === 'augmented' || quality.startsWith('suspended') ? 'steel'
            : 'gold'
      return `notation-chord notation-chord--${metal}`
    }
  }
  return null
}

const DYNAMIC_RE = /^(pp|p|mp|mf|f|ff)$/i
const KEYWORD_RE = /^(section|use|repeat|left)$/i
const COMPACT_REPEAT_RE = /^x\d+$/i
const REST_RE = /^(r|rest|pause)$/i

/**
 * Full StaffScript token map for the editor: everything {@link highlightNotation} colors, plus directives,
 * keywords, names, durations, rests, dynamics, hairpins, expressions, bars and brackets.
 */
export function highlightStaffScript(source: string): HighlightedToken[] {
  // Comments are masked before tokenizing, so notes inside them are never colored, then added back as one token each.
  const input = stripComments(source)
  const tokens: HighlightedToken[] = findComments(source).map(({ start, end }) => ({ start, end, className: 'ss-comment' }))
  let offset = 0
  let expectName = false
  let expectCount = false
  let previous: 'pitch' | 'rest' | 'other' = 'other'

  const push = (start: number, end: number, className: string) => tokens.push({ start, end, className })

  for (const line of input.split('\n')) {
    let bodyStart = 0
    const directive = line.match(/^(\s*)(@[A-Za-z][\w-]*)(\s*=\s*)?/)
    if (directive) {
      const lead = directive[1]?.length ?? 0
      const name = directive[2] ?? ''
      const key = name.slice(1).toLowerCase()
      const nameStart = offset + lead
      if (key === 'motif') {
        push(nameStart, nameStart + name.length, 'ss-directive')
        const motif = line.match(/^\s*@motif(\s+)([A-Za-z][\w-]*)(\s*=\s*)?/i)
        if (motif) {
          const motifNameStart = offset + (motif[0].length - (motif[3]?.length ?? 0) - (motif[2]?.length ?? 0))
          push(motifNameStart, motifNameStart + (motif[2]?.length ?? 0), 'ss-name')
          bodyStart = motif[0].length
        }
      } else if (METADATA.has(key)) {
        push(nameStart, nameStart + name.length, 'ss-directive')
        const valueStart = directive[0].length
        const rest = line.slice(valueStart)
        const tempo = key === 'tempo' ? rest.match(/^\d+\s+/) : null
        const valueLength = tempo ? (tempo[0].trimEnd().length) : rest.trimEnd().length
        if (valueLength > 0) {
          push(offset + valueStart, offset + valueStart + valueLength, rest.startsWith('"') ? 'ss-string' : 'ss-value')
        }
        if (!tempo) { offset += line.length + 1; continue }
        bodyStart = valueStart + tempo[0].length
      } else {
        // `@name = ( ... )` shorthand motif definition.
        push(nameStart, nameStart + name.length, 'ss-name')
        bodyStart = directive[0].length
      }
    }

    for (const match of line.slice(bodyStart).matchAll(TOKEN_PATTERN)) {
      const token = match[0]
      const start = offset + bodyStart + (match.index ?? 0)
      const end = start + token.length
      const wasPrevious = previous
      previous = 'other'

      if (expectName) { expectName = false; push(start, end, 'ss-name'); continue }
      if (expectCount) { expectCount = false; if (/^\d+$/.test(token)) { push(start, end, 'ss-number'); continue } }
      if (token.startsWith('[')) { push(start, end, 'ss-expression'); continue }
      if (token.startsWith('"')) { push(start, end, 'ss-string'); continue }
      if (/^[;|]$/.test(token)) { push(start, end, 'ss-bar'); continue }
      if (/^[(){}]$/.test(token)) { push(start, end, 'ss-bracket'); continue }
      if (token === ',') continue
      if (KEYWORD_RE.test(token) || COMPACT_REPEAT_RE.test(token)) {
        push(start, end, 'ss-keyword')
        expectName = /^(section|use)$/i.test(token)
        expectCount = /^repeat$/i.test(token)
        continue
      }
      if (token === '<' || token === '>') { push(start, end, 'ss-hairpin'); continue }
      if (token.startsWith('::')) {
        const voicedClass = pitchOrChordClass(token)
        if (voicedClass) { push(start, start + 2, 'ss-voiced'); push(start + 2, end, voicedClass); previous = 'pitch'; continue }
      }
      const className = pitchOrChordClass(token)
      if (className) {
        push(start, end, className)
        previous = className.startsWith('notation-note') || token.startsWith('::') ? 'pitch' : 'other'
        continue
      }
      if (REST_RE.test(token)) { push(start, end, 'ss-rest'); previous = 'rest'; continue }
      if ((wasPrevious === 'pitch' || wasPrevious === 'rest') && parseDuration(token)) { push(start, end, 'ss-duration'); continue }
      if (DYNAMIC_RE.test(token)) { push(start, end, 'ss-dynamic'); continue }
      if (parseDirectionToken(token, 'highlight')) { push(start, end, 'ss-expression'); continue }
    }
    offset += line.length + 1
  }
  return tokens
}
