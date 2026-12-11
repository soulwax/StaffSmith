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
    description: 'A hazy A-minor-pentatonic flute minuet in 3/4: drifting phrases, a returning storm motif, and quick flurries against long, held notes.',
    input: `@title="Minuet of the Storm"
@instrument=flute
@key=Am
@time=3/4
@tempo=108
@dur=q

@gust = ( A4 8 C5 8 E5 h )
@fall = ( G5 q E5 8 D5 8 C5 q )

section gathering {
  mp [misty] use gust ; G5 h E5 q ;
  D5 8 E5 8 G5 8 E5 8 D5 q ; C5 q A4 h ;
  use gust ; A5 q G5 8 E5 8 D5 q ;
  E5 8 D5 8 C5 8 D5 8 A4 q ; A4 h R q
}

section storm {
  mf ( A5 8 G5 8 E5 q D5 q ) ; E5 q G5 8 A5 8 C6 q ;
  < A5 q C6 h ; > use fall ;
  D5 16 E5 16 G5 16 A5 16 C6 h ; G5 8 E5 8 D5 8 C5 8 A4 q ;
  p [glassy] ( A5 h E5 q ) ; A4 h R q
}`,
  },
  {
    id: 'lightning-on-the-sea',
    label: 'Lightning on the Sea',
    mode: 'notes',
    description: 'An impressionistic D-flat-major piano piece in 6/8: flowing right-hand figures over a left-hand staff of bass notes and stacked extended chords.',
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
}

section undertow {
  mp :Ebm7 Eb4 Gb4 Bb4 Db5 Bb4 Gb4 ; :Ab7 Ab4 C5 Eb5 Gb5 Eb5 C5 ;
  :Dbmaj7 use wave ; :Gbmaj7 Gb4 Db5 Bb5 Ab5 Db5 Bb4 ;
  :Bbm7 Bb4 F5 Db6 F5 Db5 F4 ; :Ebm7 Eb5 Bb4 Gb4 Bb4 Db5 Bb4 ;
  :Ab7 Ab4 Eb5 Gb5 Eb5 C5 Ab4 ; :Dbmaj7 Db5 q F5 q Ab5 q
}

section clearing {
  p :Gbmaj7 use gleam ; :Ebm7 Eb4 Gb4 Bb4 Gb4 Db5 Gb4 ;
  :Ab7 C5 Eb5 Gb5 Eb5 C5 Ab4 ; :Dbmaj7 use wave ;
  :Bbm7 F5 Db5 Bb4 F4 Bb4 Db5 ; :Gbmaj7 Bb5 Ab5 Db5 Bb4 Gb4 Db4 ;
  :Ab7 Eb5 C5 Ab4 Gb4 Eb4 C4 ; pp :Dbmaj7 Db4 h R q
}

left {
  Db2 q ::Dbmaj7 h ; Bb2 q ::Bbm7 h ;
  Gb2 q ::Gbmaj7 h ; Ab2 q ::Ab7 h ;
  Db2 q ::Dbmaj7 h ; Eb2 q ::Ebm7 h ;
  Gb2 q ::Gbmaj7 h ; Ab2 q ::Ab7 h ;
  Bb2 q ::Bbm7 h ; Gb2 q ::Gbmaj7 h ;
  Eb2 q ::Ebm7 h ; Ab2 q ::Ab7 h ;
  Db2 q ::Dbmaj7 h ; Bb2 q ::Bbm7 h ;
  Gb2 q ::Gbmaj7 h ; Db2 q ::Dbmaj7 h ;
  Eb2 q ::Ebm7 h ; Ab2 q ::Ab7 h ;
  Db2 q ::Dbmaj7 h ; Gb2 q ::Gbmaj7 h ;
  Bb2 q ::Bbm7 h ; Eb2 q ::Ebm7 h ;
  Ab2 q ::Ab7 h ; Db2 q ::Dbmaj7 h ;
  Gb2 q ::Gbmaj7 h ; Eb2 q ::Ebm7 h ;
  Ab2 q ::Ab7 h ; Db2 q ::Dbmaj7 h ;
  Bb2 q ::Bbm7 h ; Gb2 q ::Gbmaj7 h ;
  Ab2 q ::Ab7 h ; Db2 h ::Dbmaj7 q
}`,
  },
]
