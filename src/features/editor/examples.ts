import type { InputMode } from '../../music/model/types'

export type ExamplePreset = {
  id: string
  label: string
  mode: InputMode
  description: string
  input: string
}

export const EXAMPLES: ExamplePreset[] = [
  {
    id: 'minuet-of-the-storm',
    label: 'Minuet of the Storm',
    mode: 'notes',
    description: 'A simple A-minor flute minuet in 3/4, with a returning storm motif.',
    input: `@title="Minuet of the Storm"
@instrument=flute
@key=Am
@time=3/4
@tempo=120
@dur=q

@gust = ( A4 C5 E5 )
@fall = ( G5 F5 E5 )

section gathering {
  mp use gust ; G5 E5 C5 ;
  D5 F5 E5 ; D5 B4 E5 ;
  use gust ; A5 G5 F5 ;
  E5 D5 B4 ; E5 h R
}

section storm {
  mf ( A5 G5 F5 ) ; E5 F5 G5 ;
  < A5 C6 B5 ; > use fall ;
  D5 F5 A5 ; G#5 B5 E5 ;
  p ( A5 E5 B4 ) ; A4 h R
}`,
  },
  {
    id: 'lightning-on-the-sea',
    label: 'Lightning on the Sea',
    mode: 'notes',
    description: 'An impressionistic D-flat-major piano lead sheet with flowing figures and extended harmony.',
    input: `@title="Lightning on the Sea"
@instrument=piano
@key=Db
@time=6/8
@tempo=84
@dur=8

@wave = ( Db4 Ab4 F5 Ab4 Eb5 Ab4 )
@gleam = ( Gb4 Db5 Bb5 Db5 Ab5 Db5 )

section shimmer {
  p :Dbmaj7 use wave ; :Bbm7 Bb3 F4 Db5 F4 C5 F4 ;
  :Gbmaj7 use gleam ; :Ab7 Ab4 C5 Eb5 Gb5 Eb5 C5 ;
  :Dbmaj7 use wave ; :Ebm7 Eb4 Bb4 Gb5 Bb4 F5 Bb4 ;
  :Gbmaj7 Gb4 Bb4 Db5 F5 Eb5 Db5 ; :Ab7 Ab4 C5 Eb5 Gb5 F5 Eb5
}

section lightning {
  mf :Bbm7 Bb4 Db5 F5 Ab5 F5 Db5 ; :Gbmaj7 use gleam ;
  < :Ebm7 Eb4 Gb4 Bb4 Db5 F5 Gb5 ; :Ab7 Ab4 C5 Eb5 Gb5 Ab5 C6 ;
  > :Dbmaj7 Db6 Ab5 F5 Eb5 Db5 Ab4 ; :Bbm7 Bb4 Db5 F5 Db5 Ab4 F4 ;
  p :Gbmaj7 Gb4 Bb4 Db5 Eb5 F5 Ab5 ; :Dbmaj7 Db5 F5 Ab5 Db6 q R
}`,
  },
]
