import { parseKeySignature } from '../../music/theory/signatures'

export type HeaderKey = {
  /** Raw value after `@key=`. */
  value: string
  /** Offsets of the whole `@key=...` line, excluding the line break. */
  start: number
  end: number
}

const LEADING_DIRECTIVE = /^@(?:version|title|composer|instrument|clef)\s*=/i

/** Finds the header `@key=` line, ignoring key changes that appear after the music has started. */
export function findHeaderKey(input: string): HeaderKey | null {
  let offset = 0

  for (const rawLine of input.split('\n')) {
    const line = rawLine.replace(/\r$/, '')
    const trimmed = line.trim()
    const match = trimmed.match(/^@key\s*=\s*(.+)$/i)

    if (match) {
      return { value: (match[1] ?? '').trim(), start: offset, end: offset + line.length }
    }

    if (trimmed && !trimmed.startsWith('@') && !trimmed.startsWith('//')) {
      return null
    }

    offset += rawLine.length + 1
  }

  return null
}

/** Sets the header key, replacing an existing `@key=` line or adding one after the title-style directives. */
export function setHeaderKey(input: string, key: string): string {
  const line = `@key=${key}`
  const existing = findHeaderKey(input)
  if (existing) {
    return `${input.slice(0, existing.start)}${line}${input.slice(existing.end)}`
  }

  let offset = 0
  let insertAt = 0
  for (const rawLine of input.split('\n')) {
    const trimmed = rawLine.trim()
    if (LEADING_DIRECTIVE.test(trimmed)) {
      insertAt = offset + rawLine.length + 1
    } else if (trimmed && !trimmed.startsWith('@') && !trimmed.startsWith('//')) {
      break
    }
    offset += rawLine.length + 1
  }

  if (insertAt === 0) {
    return `${line}${input ? `\n${input}` : ''}`
  }

  const before = input.slice(0, insertAt)
  return `${before.endsWith('\n') ? before : `${before}\n`}${line}\n${input.slice(insertAt)}`
}

/** The tonic and mode the picker should show for a header value, or null for numeric / "no key" values. */
export function describeKey(value: string | undefined): { tonic: string, mode: string } | null {
  const parsed = value ? parseKeySignature(value) : null
  if (!parsed?.tonic || !parsed.mode) {
    return null
  }

  const mode = parsed.mode === 'ionian' ? 'major' : parsed.mode === 'aeolian' ? 'minor' : parsed.mode
  return { tonic: parsed.tonic, mode }
}
