import type { DirectionEvent } from '../model/types'
import { parseKeySignature } from '../theory/signatures'

const DYNAMIC_MARKS = new Set(['pp', 'p', 'mp', 'mf', 'f', 'ff'])

const EXPRESSION_WORDS = new Map([
  ['dolce', 'dolce'],
  ['legato', 'legato'],
  ['staccato', 'staccato'],
  ['tenuto', 'tenuto'],
  ['cantabile', 'cantabile'],
  ['espressivo', 'espressivo'],
  ['rit', 'rit.'],
  ['rit.', 'rit.'],
  ['accel', 'accel.'],
  ['accel.', 'accel.'],
  ['a-tempo', 'a tempo'],
  ['tempo', 'a tempo'],
  // General character and articulation
  ['sostenuto', 'sostenuto'],
  ['staccatissimo', 'staccatissimo'],
  ['marcato', 'marcato'],
  ['maestoso', 'maestoso'],
  ['agitato', 'agitato'],
  ['leggiero', 'leggiero'],
  ['pesante', 'pesante'],
  ['divisi', 'divisi'],
  ['unison', 'unison'],
  // Strings
  ['arco', 'arco'],
  ['pizzicato', 'pizzicato'],
  ['pizz', 'pizz.'],
  ['col-legno', 'col legno'],
  ['sul-ponticello', 'sul ponticello'],
  ['sul-tasto', 'sul tasto'],
  ['con-sordino', 'con sordino'],
  ['senza-sordino', 'senza sordino'],
  ['spiccato', 'spiccato'],
  ['tremolo', 'tremolo'],
  // Winds and brass
  ['flutter', 'flutter'],
  ['sforzando', 'sforzando'],
  ['martellato', 'martellato'],
  ['lip-trill', 'lip trill'],
  // Harp, keys and percussion
  ['glissando', 'glissando'],
  ['gliss', 'glissando'],
  ['roll', 'roll'],
  ['secco', 'secco'],
  ['subito', 'subito'],
  ['morendo', 'morendo'],
  ['calando', 'calando'],
  ['grazioso', 'grazioso'],
  ['con-brio', 'con brio'],
  ['cantando', 'cantando'],
  ['harmonics', 'harmonics'],
  ['ricochet', 'ricochet'],
  ['ordinario', 'ordinario'],
  ['sul-G', 'sul G'],
  ['jete', 'jeté'],
  ['frullato', 'frullato'],
  ['slap-tongue', 'slap tongue'],
  ['breathy', 'breathy'],
  ['harmon-mute', 'harmon mute'],
  ['stopped', 'stopped'],
  ['bell-up', 'bell up'],
  ['open', 'open'],
  ['bisbigliando', 'bisbigliando'],
  ['una-corda', 'una corda'],
  ['tre-corde', 'tre corde'],
  ['bowed', 'bowed'],
  ['rim-shot', 'rim shot'],
])

const CRESCENDO_WORDS = new Set(['<', 'cresc', 'cresc.', 'crescendo'])
const DIMINUENDO_WORDS = new Set(['>', 'dim', 'dim.', 'decresc', 'decresc.', 'diminuendo'])

export function parseDirectionToken(token: string, id: string): DirectionEvent | null {
  const normalized = token.trim()
  const lower = normalized.toLowerCase()

  if (DYNAMIC_MARKS.has(lower)) {
    return {
      id,
      kind: 'direction',
      directionKind: 'dynamic',
      text: lower,
    }
  }

  if (CRESCENDO_WORDS.has(lower)) {
    return {
      id,
      kind: 'direction',
      directionKind: 'hairpin',
      text: lower === '<' ? 'cresc.' : 'cresc.',
      value: 'crescendo',
    }
  }

  if (DIMINUENDO_WORDS.has(lower)) {
    return {
      id,
      kind: 'direction',
      directionKind: 'hairpin',
      text: lower === '>' ? 'dim.' : 'dim.',
      value: 'diminuendo',
    }
  }

  const expression = EXPRESSION_WORDS.get(lower)
  if (expression) {
    return {
      id,
      kind: 'direction',
      directionKind: 'expression',
      text: expression,
    }
  }

  if (normalized.startsWith('[') && normalized.endsWith(']') && normalized.length > 2) {
    const expressionText = normalized.slice(1, -1).replaceAll('_', ' ')

    if (/^key:/i.test(expressionText)) {
      const parsedKey = parseKeySignature(expressionText.replace(/^key:/i, ''))
      if (!parsedKey) {
        return null
      }

      return {
        id,
        kind: 'direction',
        directionKind: 'key',
        text: parsedKey.label.trim(),
        fifths: parsedKey.fifths,
        ...(parsedKey.mode ? { keyMode: parsedKey.mode } : {}),
      }
    }

    if (/^section:/i.test(expressionText)) {
      const sectionName = expressionText.replace(/^section:/i, '').trim()
      if (sectionName) {
        return {
          id,
          kind: 'direction',
          directionKind: 'section',
          text: sectionName,
        }
      }
    }

    return {
      id,
      kind: 'direction',
      directionKind: 'expression',
      text: expressionText,
    }
  }

  return null
}
