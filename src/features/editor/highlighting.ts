import { parseDirectionToken } from '../../music/parser/notation'
import { parseChordSymbol } from '../../music/theory/chords'
import { parseScientificPitch } from '../../music/theory/pitch'

export type HighlightedToken = {
  start: number
  end: number
  className: string
}

const METADATA = new Set(['version', 'title', 'composer', 'instrument', 'clef', 'tempo', 'time', 'key', 'mode', 'dur'])
const TOKEN_PATTERN = /\[[^\]\n]*(?:\]|$)|"[^"\n]*(?:"|$)|[^\s|;,(){}]+|[|;,(){}]/g

/** Locate notation without changing source text or interpreting labels as music. */
export function highlightNotation(input: string): HighlightedToken[] {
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
