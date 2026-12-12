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
  {
    id: 'mist-over-the-water-garden',
    label: 'Mist Over the Water Garden',
    mode: 'notes',
    description: 'A long, hazy D-major-pentatonic flute piece in 4/4: rising ripples, long glassy tones and quick sprays of sixteenths over 48 measures.',
    input: `@title="Mist Over the Water Garden"
@instrument=flute
@key=D
@time=4/4
@tempo=72
@dur=q

@ripple = ( D5 8 E5 8 F#5 8 A5 8 B5 q A5 q )
@drop = ( B5 q A5 8 F#5 8 E5 h )
@mist = ( F#5 h E5 q D5 q )
@spray = ( A4 16 B4 16 D5 16 E5 16 F#5 q A5 h )

section haze {
  mp [misty] use mist ; A4 q B4 q D5 h ; use ripple ; F#5 8 E5 8 D5 8 B4 8 A4 h ;
  use mist ; E5 q F#5 q A5 h ; use ripple ; B5 h A5 q F#5 q ;
  D5 8 E5 8 F#5 8 E5 8 D5 q B4 q ; use drop ; A4 h B4 q D5 q ; D5 w
}

section swell {
  mf use spray ; B5 q A5 q F#5 q E5 q ; use ripple ; D6 h B5 q A5 q ;
  < F#5 8 A5 8 B5 8 D6 8 E6 q D6 q ; use drop ; A5 8 B5 8 A5 8 F#5 8 E5 8 D5 8 B4 q ;
  use spray ; F#6 h E6 q D6 q ; D6 8 B5 8 A5 8 F#5 8 E5 q D5 q ;
  > B5 q A5 q F#5 h ; E5 h R h
}

section stillness {
  p [glassy] D5 w ; use mist ; A4 q B4 8 D5 8 E5 h ; F#5 w ;
  E5 q D5 q B4 q A4 q ; use mist ; B4 h D5 h ;
  A4 16 B4 16 D5 16 E5 16 F#5 16 E5 16 D5 16 B4 16 A4 h ; D5 h F#5 q E5 q ;
  use drop ; D5 q B4 q A4 h ; pp D5 w
}

section return {
  mp use mist ; use ripple ; F#5 q A5 q B5 h ; use drop ;
  mf use ripple ; A5 8 F#5 8 E5 8 D5 8 B4 q A4 q ; use spray ; D6 q B5 q A5 h ;
  > F#5 h E5 q D5 q ; p B4 q A4 q F#4 h ; D5 h A4 h ; pp D5 w
}`,
  },
  {
    id: 'lantern-rain',
    label: 'Lantern Rain',
    mode: 'notes',
    description: 'A long, impressionistic black-key piano piece in 3/4 with both hands: drifting pentatonic figures over low bass notes and stacked add9, sus2 and minor-seventh chords, 48 measures.',
    input: `@title="Lantern Rain"
@instrument=piano
@key=Gb
@time=3/4
@tempo=66
@dur=8

@drift = ( Gb5 8 Ab5 8 Bb5 8 Db6 8 Bb5 8 Ab5 8 )
@bell = ( Db6 q Bb5 q Gb5 q )
@rain = ( Eb6 16 Db6 16 Bb5 16 Ab5 16 Gb5 q Eb5 q )
@pool = ( Bb4 h Db5 q )

section rainfall {
  p use pool ; use drift ;
  Gb5 q Bb5 q Db6 q ; use bell ;
  use pool ; Ab5 8 Bb5 8 Db6 8 Eb6 8 Db6 8 Bb5 8 ;
  use drift ; Eb6 h Db6 q ;
  Bb5 q Ab5 q Gb5 q ; use rain ;
  Db5 h Gb5 q ; Gb4 h R q
}

section lanterns {
  mf use drift ; Db6 8 Eb6 8 Gb6 8 Eb6 8 Db6 8 Bb5 8 ;
  use rain ; Gb6 q Eb6 q Db6 q ;
  < use bell ; Bb5 8 Db6 8 Eb6 8 Gb6 8 Ab6 q ;
  use drift ; Ab6 h Gb6 q ;
  Eb6 16 Db6 16 Bb5 16 Ab5 16 Gb5 16 Ab5 16 Bb5 16 Db6 16 Eb6 q ; > use bell ;
  Db6 q Bb5 q Gb5 q ; Eb5 h Gb5 q
}

section puddles {
  p [glassy] Gb5 h Ab5 q ; use pool ;
  Bb4 8 Db5 8 Eb5 8 Gb5 8 Eb5 8 Db5 8 ; Gb5 h Eb5 q ;
  use pool ; Db5 q Eb5 q Gb5 q ;
  Ab4 h Bb4 q ; use rain ;
  use pool ; Gb5 8 Eb5 8 Db5 8 Bb4 8 Ab4 8 Gb4 8 ;
  Eb5 h Db5 q ; Gb4 h R q
}

section clearing {
  mp use drift ; use bell ;
  use pool ; Gb5 q Ab5 q Bb5 q ;
  mf use rain ; Db6 q Eb6 q Gb6 q ;
  use drift ; > Eb6 h Db6 q ;
  p use pool ; Bb5 q Ab5 q Gb5 q ;
  Db5 h Bb4 q ; pp Gb4 h R q
}

left {
  Gb2 q ::Gbadd9 h ; Eb2 q ::Ebm7 h ; Db2 h ::Dbsus2 q ; Ab2 q ::Absus2 h ;
  Gb2 q ::Gbadd9 h ; Eb2 h ::Ebm7 q ; Db2 q ::Dbsus2 h ; Ab2 q ::Absus2 h ;
  Gb2 h ::Gbadd9 q ; Eb2 q ::Ebm7 h ; Db2 q ::Dbsus2 h ; Ab2 h ::Absus2 q ;
  Gb2 q ::Gbadd9 h ; Eb2 q ::Ebm7 h ; Db2 h ::Dbsus2 q ; Ab2 q ::Absus2 h ;
  Gb2 q ::Gbadd9 h ; Eb2 h ::Ebm7 q ; Db2 q ::Dbsus2 h ; Ab2 q ::Absus2 h ;
  Gb2 h ::Gbadd9 q ; Eb2 q ::Ebm7 h ; Db2 q ::Dbsus2 h ; Ab2 h ::Absus2 q ;
  Gb2 q ::Gbadd9 h ; Eb2 q ::Ebm7 h ; Db2 h ::Dbsus2 q ; Ab2 q ::Absus2 h ;
  Gb2 q ::Gbadd9 h ; Eb2 h ::Ebm7 q ; Db2 q ::Dbsus2 h ; Ab2 q ::Absus2 h ;
  Gb2 h ::Gbadd9 q ; Eb2 q ::Ebm7 h ; Db2 q ::Dbsus2 h ; Ab2 h ::Absus2 q ;
  Gb2 q ::Gbadd9 h ; Eb2 q ::Ebm7 h ; Db2 h ::Dbsus2 q ; Ab2 q ::Absus2 h ;
  Gb2 q ::Gbadd9 h ; Eb2 h ::Ebm7 q ; Db2 q ::Dbsus2 h ; Ab2 q ::Absus2 h ;
  Gb2 h ::Gbadd9 q ; Eb2 q ::Ebm7 h ; Db2 q ::Dbsus2 h ; Ab2 h ::Absus2 q
}`,
  },
]
