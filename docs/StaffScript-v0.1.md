# StaffScript v0.1

StaffScript is StaffSmith's official readable text notation language. It is designed for quick human entry, stable parser tests, MusicXML export. Preferred file extension: `.staff`; `.staff.txt` is fine for examples and plain-text sharing.

## Quick Example

```staff
@version=0.1
@title="Take 5 for the Flute"
@instrument=flute
@clef=treble
@tempo=120
@time=5/4
@key=Dm
@dur=q

@motif intro = ( D5, F5, A5 h )
@motif fall = > G5, F5, E5, D5

section intro {
  mp [intro] use intro ; use fall, R q
}

repeat 2 {
  use intro
}
```

## Metadata

Metadata directives may appear on their own lines before the music:

```staff
@version=0.1
@title="Title"
@composer="Composer"
@instrument=flute
@clef=treble
@tempo=120
@time=5/4
@key=Dm
@dur=q
```

Supported keys are `version`, `title`, `composer`, `instrument`, `clef`, `tempo`, `time`, `key`, `mode`, and `dur`. Unknown keys are preserved in score metadata where reasonable and do not crash parsing.

The notation trinity is optional. If it is omitted, StaffSmith renders treble/violin clef, no key signature, and 4/4.

`@clef` accepts `treble`, `violin`, `bass`, `alto`, and `tenor`.

`@key` accepts all conventional key signatures by name, including `C`, `Dm`, `B-flat minor`, `F# major`, and direct fifth counts from `-7` to `7`. Modes are accepted too: `D dorian`, `E phrygian`, `F lydian`, `G mixolydian`, `A aeolian`, `B locrian` (and `ionian`), written with a space or a hyphen (`D-dorian`). A mode renders the key signature of its relative major, so `D dorian` shows no sharps or flats and `G dorian` shows one flat. Tonics whose signature would need more than seven sharps or flats are rejected. `♯` and `♭` can be used instead of `#` and `b`, and the mode is written into the exported MusicXML. Values like `none`, `open`, and `atonal` render no key signature.

A `@key` line placed after the music has started is a **key change** rather than a header value. It takes effect from the next bar, and the header key is left alone:

```staff
@key=C
C4 q, D4 q, E4 q, F4 q ;
@key=D dorian
D4 q, E4 q, F4 q, G4 q
```

A key change can also be written inline as `[key:G]`, `[key:Bb-minor]`, or `[key:E_dorian]`. If it follows a note or rest inside a bar, it takes effect from the next bar.

`@time` accepts values like `4/4`, `5/4`, `6/8`, `7/8`, and `12/8`, plus `common` and `cut`.

`@tempo` accepts 20-300 BPM. `@dur` sets the default duration for notes and rests. `@mode=notes` and `@mode=chords` remain supported for older projects.

## Notes, Rests, Durations

Pitches use note name plus octave. Sharps, flats, double sharps (`F##4`) and double flats (`Bbb4`) are supported:

```staff
C4 q, F#5 8, Bb5 h
```

Rests use `R`, `rest`, or `pause`:

```staff
R w ; rest q, pause h
```

Durations are `w`, `h`, `q`, `8`, `16`, and `32`. You can also write `whole`, `half`, `quarter`, `eighth`, `sixteenth`, and `thirtysecond`, including in `@dur`. Omitted durations use `@dur` when present, otherwise `q`.

## Bars and Slurs

Use `;` to separate bars. The older `|` separator remains supported. Use spaced parentheses for slurs:

```staff
( C4 8, D4 8, E4 q ) pause q, G4 h
```

Slurs attach to notes only, not rests.

## Dynamics and Expressions

Dynamics: `pp`, `p`, `mp`, `mf`, `f`, `ff`.

Hairpins: `<`, `cresc`, `cresc.`, `>`, `dim`, `dim.`, `decresc`, `decresc.`, `diminuendo`.

Built-in expressions: `dolce`, `legato`, `staccato`, `staccatissimo`, `tenuto`, `cantabile`, `espressivo`, `sostenuto`, `marcato`, `maestoso`, `agitato`, `leggiero`, `pesante`, `subito`, `morendo`, `calando`, `grazioso`, `con-brio`, `cantando`, `rit.`, `accel.`, `a-tempo`, `tempo`.

Orchestral expressions: strings `arco`, `pizzicato`, `col-legno`, `sul-ponticello`, `sul-tasto`, `sul-G`, `con-sordino`, `senza-sordino`, `spiccato`, `tremolo`, `harmonics`, `ricochet`, `ordinario`, `jete`, `divisi`, `unison`; winds and brass `flutter`, `frullato`, `slap-tongue`, `breathy`, `sforzando`, `martellato`, `lip-trill`, `harmon-mute`, `stopped`, `bell-up`, `open`; harp, keys and percussion `glissando`, `bisbigliando`, `roll`, `secco`, `una-corda`, `tre-corde`, `bowed`, `rim-shot`. Multi-word terms use a hyphen, which is shown as a space in the score.

Bracketed expressions remain free-form:

```staff
[freestyle] [cadenza-like] [warm tone]
```

## Sections

Formal sections create section markers and parse their contents:

```staff
section intro {
  D5 q, F5 q, A5 h
}
```

Inline labels remain valid:

```staff
[intro] D5 q, F5 q, A5 h
```

Section blocks can also be referenced with `use sectionName` when no motif with that name exists. If a motif and section share a name, the motif wins.

## Motifs

Motifs are reusable phrases:

```staff
@motif intro = ( D5 q, F5 q, A5 h )
@motif fall = G5 q, F5 q, E5 q, D5 q

use intro
use fall
```

Compact aliases are supported:

```staff
@intro = ( D5 q, F5 q, A5 h )
use intro
```

Motifs may include bars, slurs, dynamics, expressions, rests, and other motif uses. Missing motifs and recursive motifs produce parse errors.

## Repeats

Repeat blocks expand into repeated notation:

```staff
repeat 2 {
  D5 q, F5 q, A5 h
}

x2 {
  G5 q, F5 q, E5 q, D5 q
}
```

Repeat counts must be positive integers.

## Chord symbols

Place a chord symbol at the current position with `:`. It appears above the next note or rest and does not add duration:

```staff
:Cmaj7 C4 q, E4 q, G4 h ; :Dm7 D4 h, :G7 G4 h ; :Cmaj7 C5 w
```

Use a rest to give a chord-only bar duration, for example `:F#dim R w`. Write `:C7` for a dominant chord; `C7` is a note in octave 7. Legacy chord-only projects and `@mode=chords` continue to use their original timed chord interpretation. To add melody to one, prefix its chords with `:` and add notes or rests to give the bars their timing.

## Grammar Sketch

```text
document       := metadata* statement*
metadata       := "@" key "=" value | "@motif" name "=" phrase | "@" name "=" phrase
statement      := section | repeat | use | phrase
section        := "section" name "{" statement* "}"
repeat         := ("repeat" integer | "x" integer) "{" statement* "}"
use            := "use" name
phrase         := item (separator item)*
item           := direction | slur | note | rest | chord
chord          := ":" chord-symbol
note           := pitch duration?
rest           := ("R" | "rest" | "pause") duration?
pitch          := [A-G] accidental? octave
duration       := "w" | "h" | "q" | "8" | "16" | "32" | duration-name
direction      := dynamic | expression | hairpin | "[" text "]"
separator      := "," | ";" | "|"
```

## Current Limitations

- Melody is monophonic; chord symbols are lead-sheet annotations.
- Tuplets, ties, articulations as note notations, lyrics, beams by author intent, and multi-track arrangements are not implemented.
- Chord symbols support a subset of lead-sheet harmony.
- MusicXML export prioritizes graceful rendering over perfect engraving semantics.
- Section and motif expansion is intentionally simple and deterministic.

## Roadmap

Future StaffScript work may add MIDI export, MusicXML polish, relative pitch, richer articulation export, humanization, DAW export, multi-track arrangements, and better project/sample synchronization.
