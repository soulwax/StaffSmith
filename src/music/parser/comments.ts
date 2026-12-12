export type CommentRange = { start: number, end: number }

/**
 * Finds `// line` and block comments. Quoted strings and `[bracketed text]` are skipped so that
 * `@title="Live // Lunch"` and `[sul pont. // bridge]` stay intact. An unterminated block comment runs to the end.
 */
export function findComments(input: string): CommentRange[] {
  const ranges: CommentRange[] = []
  let index = 0
  let inQuote = false
  let inBracket = false

  while (index < input.length) {
    const char = input[index]
    const next = input[index + 1]

    if (char === '\n') {
      inQuote = false
      inBracket = false
      index += 1
    } else if (inQuote) {
      if (char === '"') inQuote = false
      index += 1
    } else if (inBracket) {
      if (char === ']') inBracket = false
      index += 1
    } else if (char === '"') {
      inQuote = true
      index += 1
    } else if (char === '[') {
      inBracket = true
      index += 1
    } else if (char === '/' && next === '/') {
      const newline = input.indexOf('\n', index)
      const end = newline === -1 ? input.length : newline
      ranges.push({ start: index, end })
      index = end
    } else if (char === '/' && next === '*') {
      const close = input.indexOf('*/', index + 2)
      const end = close === -1 ? input.length : close + 2
      ranges.push({ start: index, end })
      index = end
    } else {
      index += 1
    }
  }

  return ranges
}

/** Blanks comments with spaces (keeping line breaks) so every offset and line number stays valid. */
export function stripComments(input: string): string {
  const ranges = findComments(input)
  if (ranges.length === 0) return input

  let output = ''
  let last = 0
  for (const { start, end } of ranges) {
    output += input.slice(last, start) + input.slice(start, end).replace(/[^\n]/g, ' ')
    last = end
  }
  return output + input.slice(last)
}
