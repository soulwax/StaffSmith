export const NOTE_SYNTAX_EXAMPLES = [
  '@dur=q D5, F5, A5 h',
  'C4 q, E4 q, G4 h',
  'C4 h, pause h | R w | D4 w',
  'section intro { D5 q, F5 q, A5 h }',
  '@motif intro = ( D5 q, F5 q, A5 h ) use intro',
  'repeat 2 { D5 q, F5 q, A5 h }',
  '( C4 8, D4 8, E4 q ) pause q, G4 32, A4 32, B4 16, C5 8',
  'mf [dolce] C4 q, E4 q, G4 h',
  'pp [flutter] F#5 32, G5 32, A5 16, pause 8, ( Bb5 8, C6 8 )',
  'p C4 E4 G4 | < F4 A4 C5 | > G4 h',
  'C4 q, D4 q, E4 q, F4 q | G4 h, R h',
] as const

export const CHORD_SYNTAX_EXAMPLES = [
  '@mode=chords Cmaj7 | Am7 | Dm7 G7 | Cmaj7',
  'Cmaj7 | Am7 | Dm7 G7 | Cmaj7',
  'mf Cmaj7 | < Am7 | Dm7 G7 | p Cmaj7',
  'C | Cm | Cmaj7 | Cmin7 | C7 | Cm7',
  'Cdim | Caug | Csus4 | Cadd9 | F#dim | Bbmaj7',
] as const

export const DYNAMIC_TOKENS = ['pp', 'p', 'mp', 'mf', 'f', 'ff'] as const

export const EXPRESSION_TOKENS = [
  'dolce',
  'legato',
  'staccato',
  'tenuto',
  'cantabile',
  'espressivo',
  'rit.',
  'accel.',
  'a-tempo',
  'tempo',
  '[free text]',
] as const

export const HAIRPIN_TOKENS = ['<, cresc, cresc.', '>, dim, dim., decresc, decresc.'] as const

export const EXOTIC_EXPRESSION_EXAMPLES = ['[flutter]', '[sul pont.]', '[snap pizz.]', '[breathy]', '[glassy]'] as const
