export const NOTE_SYNTAX_EXAMPLES = [
  '@dur=q\nD5, F5, A5 h',
  'C4 q, E4 q, G4 h',
  'C4 h, pause h ; R w ; D4 w',
  'section intro { D5 q, F5 q, A5 h }',
  '@motif intro = ( D5 q, F5 q, A5 h )\nuse intro',
  'repeat 2 { D5 q, F5 q, A5 h }',
  '( C4 8, D4 8, E4 q ) pause q, G4 32, A4 32, B4 16, C5 8',
  'mf [dolce] C4 q, E4 q, G4 h',
  'pp [flutter] F#5 32, G5 32, A5 16, pause 8, ( Bb5 8, C6 8 )',
  'p C4 E4 G4 ; < F4 A4 C5 ; > G4 h',
  'C4 q, D4 q, E4 q, F4 q ; G4 h, R h',
  '// a line comment\nC4 q /* or a block comment */ D4 q',
  'C5 h, E5 q ; left { C3 q ::Cmaj7 h }',
] as const

export const CHORD_SYNTAX_EXAMPLES = [
  ':Cmaj7 C4 q, E4 q, G4 h ; :Am7 A4 w',
  ':Dm7 D4 h, :G7 G4 h ; :Cmaj7 C5 w',
  ':C R w ; :F#dim R w ; :Bbmaj7 R w',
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
  'sostenuto',
  'staccatissimo',
  'marcato',
  'maestoso',
  'agitato',
  'leggiero',
  'pesante',
  'divisi',
  'unison',
  'arco',
  'pizzicato',
  'col-legno',
  'sul-ponticello',
  'sul-tasto',
  'con-sordino',
  'senza-sordino',
  'spiccato',
  'tremolo',
  'flutter',
  'sforzando',
  'martellato',
  'lip-trill',
  'glissando',
  'roll',
  'secco',
  '[free text]',
] as const

export const HAIRPIN_TOKENS = ['<, cresc, cresc.', '>, dim, dim., decresc, decresc.'] as const

export const EXOTIC_EXPRESSION_EXAMPLES = ['[flutter]', '[sul pont.]', '[snap pizz.]', '[breathy]', '[glassy]'] as const
