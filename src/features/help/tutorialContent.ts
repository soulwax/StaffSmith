/**
 * Content for the Help page's Tutorial tab. Every `source`, chord spelling and "not supported" snippet here is
 * exercised by tests/tutorial.test.ts, so the tutorial cannot drift away from what the parser actually does.
 */

export type Lesson = {
  id: string
  title: string
  /** One or two sentences introducing the lesson. */
  intro: string
  /** Things that behave differently from what most people expect. Shown in a highlighted "Watch out" box. */
  quirks: string[]
  /** A complete StaffScript example that parses without errors. */
  source: string
  /** Optional closing note shown under the example. */
  after?: string
  /** Whether the example's bars all add up exactly (no "rhythmically incomplete" warning). Defaults to true. */
  complete?: boolean
}

export const LESSONS: Lesson[] = [
  {
    id: 'first-bars',
    title: 'Your first bars',
    intro:
      'A header sets the clef, time signature and default note length. Then you write notes as a letter, an octave number and an optional duration, and end each bar with a semicolon.',
    quirks: [
      'Notes need an octave number: C4 is middle C. A bare C, Bb or F# is read as a chord symbol, not a note.',
      'A duration belongs to one note only. It does not carry on to the next note. @dur is the length a note gets when you give it none. So in G4 h, E4 the E4 is a quarter note (the @dur), not a half note.',
      'Every bar must add up to the time signature. Too long is an error (Measure exceeds 4/4). Too short is allowed and padded with rests, with a warning.',
      'Commas and spaces both separate notes. Only ; ends a bar.',
    ],
    source: `@title="First Steps"
@clef=treble
@time=4/4
@tempo=96
@dur=q

C4, D4, E4, F4 ;
G4 h, E4 h ;
C5 w`,
  },
  {
    id: 'rests-rhythm',
    title: 'Rests and shorter notes',
    intro:
      'Rests use R, rest or pause with the same durations as notes: w, h, q, 8, 16, 32 (or the names whole, half, quarter, eighth, sixteenth, thirtysecond).',
    quirks: [
      'Dotted notes (q.), ties, triplets and grace notes are not supported yet; they give an "Expected a note" error.',
      'To hold a note across a bar line, write the same pitch twice and join the two notes with a slur: ( C4 h, C4 q ). It looks like a tie, but it is a slur.',
      'A bar of 3/4 is 24 units: q = 8, 8 = 4, 16 = 2, 32 = 1. Adding up the units is the quickest way to find a bar that is too long.',
    ],
    source: `@time=3/4
@dur=q

R q, C4 8, D4 8, E4 q ;
G4 h, R q ;
C5 8, B4 8, A4 8, G4 8, F4 q ;
E4 16, F4 16, G4 16, A4 16, B4 q, R q ;
( C5 h, C5 q )`,
  },
  {
    id: 'keys',
    title: 'Keys and accidentals',
    intro:
      '@key draws the key signature at the start of the staff. It does not change the notes you write.',
    quirks: [
      'You still write every sharp and flat yourself. In D major, F5 is F natural (the score prints a natural sign) and F#5 is the F sharp that belongs to the key.',
      'The same goes for minor keys: in A minor the raised seventh must be written G#4.',
      'A key is a tonic plus a mode: D major, Bb minor, F# lydian, E-flat dorian. Sharps and flats can be written # and b, "sharp" and "flat", or ♯ and ♭. A tonic that would need more than seven sharps or flats (such as G# major) is rejected.',
      'You can also give the number of sharps (positive) or flats (negative): @key=-3.',
      'Double sharps and flats are written F##4 and Bbb4.',
    ],
    source: `@title="Accidentals Are Yours"
@key=D major
@dur=q

D5, E5, F#5, G5 ;
A5, F#5, D5, C#5 ;
D5, E5, F5, G5 ;
A5 h, F#5 h ;
D5 w`,
    after:
      'The third bar uses F5 on purpose: it prints a natural sign because the key signature says F sharp. If you meant F sharp, write F#5.',
  },
  {
    id: 'modes-key-changes',
    title: 'Modes and key changes',
    intro:
      'Modes are keys too. A mode shows the key signature of its relative major, so D dorian has no sharps or flats and G dorian has one flat.',
    quirks: [
      'A @key line after the first note is a key change, not a new header. It takes effect from the next bar, and the header key is left alone.',
      'You can also write a key change inline: [key:G], [key:Bb-minor] or [key:E_dorian]. If it follows a note inside a bar, it takes effect from the next bar.',
      'A key change applies to both hands. The left hand cannot have its own key.',
      'Only the key can change mid-piece. @time, @clef and @tempo are set once for the whole score, and a @time line in the middle changes every bar, not just the bars after it.',
    ],
    source: `@title="Modal Shift"
@key=D dorian
@dur=q

D5, E5, F5, G5 ;
A5, G5, F5, E5 ;
D5 w ;
@key=G dorian
G5, A5, Bb5, C6 ;
D6, C6, Bb5, A5 ;
G5 w`,
  },
  {
    id: 'dynamics-expression',
    title: 'Dynamics, slurs and expression',
    intro:
      'Dynamics (pp p mp mf f ff), hairpins (< and >), expression words and slurs are written next to the note they belong to.',
    quirks: [
      'Markings take no time. Put them directly before the note they apply to.',
      '< and > are printed as the words cresc. and dim. at that point. They are not drawn as wedges.',
      'Built-in expressions are single words. Where the printed term has a space, use a hyphen: sul-ponticello prints as "sul ponticello".',
      'Anything not built in goes in brackets, and an underscore becomes a space: [sul_pont.] or [warm tone].',
      'Slurs are spaced parentheses around the notes: ( G4 q, B4 q ). Keep a slur inside one bar.',
    ],
    source: `@title="Strings"
@instrument=violin
@key=G
@time=3/4
@dur=q

mp [dolce] ( G4 q, B4 q, D5 q ) ;
< ( E5 h, D5 q ) ;
f arco G5 q, F#5 q, E5 q ;
> ( D5 h, B4 q ) ;
p pizzicato G4 q, D4 q, G3 q ;
sul-ponticello pp G4 h, R q`,
    after:
      'Orchestral terms such as arco, pizzicato, col-legno, sul-tasto, con-sordino, flutter, frullato, harmon-mute, glissando and divisi are built in. The expression menu above the editor lists them all.',
  },
  {
    id: 'motifs-sections',
    title: 'Motifs, sections and repeats',
    intro:
      'Write a phrase once as a motif and reuse it with use. Group bars into named sections. Repeat bars with repeat 2 { } or x2 { }.',
    quirks: [
      'repeat and x2 copy the bars out. No repeat signs are drawn, and the score gets the full number of bars.',
      'A section is a label plus a group of bars. It prints its name in bold above the first bar.',
      'Define reusable phrases with @motif name = ... or @name = ... Both forms work.',
      'Parentheses around a motif are a slur, so every use of that motif is slurred. Leave them off for plain notes. In the example, call is slurred and answer is not.',
    ],
    source: `@title="Building Blocks"
@key=C
@time=4/4
@dur=q

@call = ( C5 q, E5 q, G5 h )
@answer = G5 q, E5 q, C5 h

section theme {
  mf use call ; use answer ;
  use call ; C5 w
}

x2 {
  p E5 q, D5 q, C5 h
}`,
  },
  {
    id: 'chord-symbols',
    title: 'Chord symbols over a melody',
    intro:
      'Start a chord symbol with a colon and put it before the note where the chord changes. It prints above the staff exactly as you typed it.',
    quirks: [
      'A chord symbol takes no time. It attaches to the next note or rest, so you can change chords in the middle of a bar.',
      'Always use the colon. :Am7 is a chord symbol; a bare Am7 happens to work, but A4 is a note, and the difference is easy to lose.',
      'To show a chord with no melody note, put a rest after it: :Am7 R w.',
      'Spell the symbol the way you want it read. The score shows your text as typed.',
    ],
    source: `@title="Lead Sheet"
@key=C
@time=4/4
@dur=q

:Cmaj7 E5 q, G5 q, B5 h ;
:Am7 A5 q, G5 q, E5 h ;
:Dm7 F5 q, A5 q, :G7 B5 q, D6 q ;
:Cmaj7 C6 w`,
  },
  {
    id: 'complicated-chords',
    title: 'Complicated chords',
    intro:
      'Any symbol the chord reader understands can be used: extensions, alterations, suspensions, diminished and augmented chords, and slash chords. The table below lists spellings that are tested.',
    quirks: [
      'No spaces, commas or parentheses inside a symbol. Write CmMaj7, not Cm(maj7).',
      'Spell altered chords out. :C7alt works; :Calt does not.',
      'Standard spellings (maj7, m7, dim7, m7b5) are safest. The exported MusicXML also records the chord type, and it guesses it from the name.',
      'Slash chords put the bass note after a slash: :Cmaj7/G, :Am7/G, :C/E.',
    ],
    source: `@title="Turnaround"
@key=C
@time=4/4
@dur=q

:Dm9 F5 q, A5 q, C6 h ;
:G7b9 B5 q, D6 q, F6 h ;
:Cmaj7/E E6 w ;
:A7#9 C#6 q, E6 q, G6 h ;
:Dm7 D6 h, :G7sus4 C6 q, :G7 B5 q ;
:Cmaj9 C6 w`,
  },
  {
    id: 'voiced-chords',
    title: 'Voiced chords with ::',
    intro:
      'A double colon prints the chord as real stacked notes with a duration. This is how you write block chords and pads.',
    quirks: [
      ': is a symbol only (no notes, no time). :: is the notes themselves and uses up time, like any note.',
      'The notes stack upward from octave 4 in chord order: root, third, fifth, seventh, then extensions. ::C13 is C4 E4 G4 Bb4 D5 A5. Big chords get very wide.',
      'Slash chords turn into inversions: ::C/E is E4 G4 C5.',
      'There is no syntax for hand-picked voicings. If you need a specific voicing, write the notes one at a time, or use the left hand.',
      'The duration goes after the chord: ::Cmaj7 w. Without one, the chord gets the @dur length.',
    ],
    source: `@title="Pads"
@instrument=piano
@key=C
@time=4/4

::Cmaj7 w ;
::Am9 w ;
::Dm7 h, ::G13 h ;
::Cmaj9 w`,
  },
  {
    id: 'left-hand',
    title: 'Two hands: the left { } block',
    intro:
      'Put the left hand in a left { } block. It becomes a second staff in bass clef under the right hand. The header (@time, @key, @dur) is shared by both hands.',
    quirks: [
      'The left-hand staff is always bass clef, whatever @clef says. Pitches are real: C3 is below middle C, so write bass notes in octaves 1 to 3.',
      'Bars line up by position: bar 1 of the left hand sits under bar 1 of the right. If the counts differ, you get a warning and the shorter hand is padded with rests.',
      'Chord symbols (:Cmaj7) in the left hand are not printed. Put chord symbols in the right hand, and use :: in the left hand for actual notes.',
      'A :: chord in the left hand stacks from octave 3, one octave lower than in the right hand. ::Cmaj7 there is C3 E3 G3 B3.',
      '@motif phrases can be reused in the left hand. section names cannot (error: Unknown motif). repeat and x2 work inside left.',
      'Errors inside the block start with "Left hand:" so you can tell which staff has the problem.',
    ],
    source: `@title="Waltz for Two Hands"
@instrument=piano
@key=C
@time=3/4
@tempo=96
@dur=q

mp :C E5 h, G5 q ;
:G7 F5 h, D5 q ;
:Am E5 q, A5 q, C6 q ;
:C G5 h, R q

left {
  C3 q, ::C q, ::C q ;
  G2 q, ::G7 q, ::G7 q ;
  A2 q, ::Am q, ::Am q ;
  C3 q, ::C q, R q
}`,
  },
  {
    id: 'left-hand-patterns',
    title: 'Left-hand patterns with motifs',
    intro:
      'Bass lines repeat a lot. Define them once with @motif and use them in the left hand. The right hand carries the chord symbols.',
    quirks: [
      'Count your bars: every ; in the left block must line up with one in the right hand.',
      'Define motifs at the top. A motif can be used in either hand.',
      'These motifs have no parentheses, so the bass notes are not slurred.',
    ],
    source: `@title="Walking Bass"
@instrument=piano
@key=F
@time=4/4
@tempo=120
@dur=q

@walk = F2 q, A2 q, C3 q, A2 q
@turn = Bb2 q, D3 q, C3 q, A2 q

mf :Fmaj7 A5 h, C6 h ;
:Bbmaj7 D6 h, F6 h ;
:Gm7 D6 h, Bb5 h ;
:C7 G5 h, E5 h

left {
  use walk ;
  use turn ;
  G2 q, Bb2 q, D3 q, Bb2 q ;
  C3 q, E3 q, G3 q, E3 q
}`,
  },
  {
    id: 'whole-piece',
    title: 'Putting it together',
    intro:
      'A short piano piece in A minor that uses everything so far: a key with a raised seventh, sections, slurs, dynamics, hairpins, chord symbols, a voiced final chord, and a left hand built from motifs.',
    quirks: [
      'The raised seventh G# is written out in the E7 bars. The key signature has no sharps.',
      'The left hand has eight bars, matching the right hand.',
    ],
    source: `@title="Evening Study"
@instrument=piano
@clef=treble
@key=A minor
@time=4/4
@tempo=88
@dur=q

@pulse = A2 q, E3 q, A3 q, E3 q
@pulseG = G2 q, D3 q, G3 q, D3 q

section theme {
  p [dolce] :Am ( A4 q, C5 q, E5 h ) ;
  :E7 ( G#4 q, B4 q, D5 h ) ;
  :Am ( A4 q, C5 q, E5 q, A5 q ) ;
  < :Dm7 D5 q, F5 q, A5 h
}

section ending {
  mf :G7 G5 q, F5 q, D5 h ;
  :Cmaj7 E5 q, G5 q, B5 h ;
  :E7 > A5 q, G#5 q, E5 h ;
  pp ::Am w
}

left {
  use pulse ;
  E2 q, B2 q, E3 q, B2 q ;
  use pulse ;
  D2 q, A2 q, D3 q, A2 q ;
  use pulseG ;
  C2 q, G2 q, C3 q, G2 q ;
  E2 q, B2 q, E3 q, B2 q ;
  A2 w
}`,
  },
]

export type ChordSpellingGroup = {
  label: string
  symbols: string[]
}

/** Chord symbols that are verified to parse, grouped by kind. Shown as a reference table. */
export const CHORD_SPELLINGS: ChordSpellingGroup[] = [
  { label: 'Sixths and sevenths', symbols: ['C6', 'Cm6', 'C6/9', 'Cmaj7', 'Cm7', 'C7', 'CmMaj7'] },
  { label: 'Extensions', symbols: ['C9', 'Cmaj9', 'Cm9', 'C11', 'C13', 'Cadd9'] },
  { label: 'Alterations', symbols: ['C7b9', 'C7#9', 'C7b5', 'C7#5', 'C7#11', 'G7b13', 'G13b9', 'C7alt', 'Cmaj7#11', 'Cmaj7#5'] },
  { label: 'Diminished, half-diminished, augmented', symbols: ['Cdim', 'Cdim7', 'Cm7b5', 'Caug', 'C+'] },
  { label: 'Suspended and power', symbols: ['Csus2', 'Csus4', 'C7sus4', 'C9sus4', 'C5'] },
  { label: 'Slash chords (bass note)', symbols: ['C/E', 'C/G', 'Cmaj7/G', 'Am7/G', 'Dm7/C'] },
  { label: 'With sharps and flats in the root', symbols: ['F#m7b5', 'Bb7alt', 'Ebmaj7', 'Abmaj9', 'Dbmaj7#11'] },
]

export type ChordMistake = { wrong: string, right: string, why: string }

/** Spellings that look reasonable but fail, with the spelling to use instead. */
export const CHORD_MISTAKES: ChordMistake[] = [
  { wrong: 'Cm(maj7)', right: 'CmMaj7', why: 'Parentheses are not allowed inside a chord symbol.' },
  { wrong: 'Calt', right: 'C7alt', why: 'alt needs the 7 in front of it.' },
]

export type Unsupported = { feature: string, snippet: string, instead: string }

/** Things people reach for that StaffScript does not have yet. Each snippet produces an error. */
export const NOT_SUPPORTED: Unsupported[] = [
  { feature: 'Dotted notes', snippet: 'C4 q.', instead: 'Split the time across notes of different lengths, or use a slur between two notes of the same pitch.' },
  { feature: 'Ties', snippet: 'C4 q ~ C4 q', instead: 'Use a slur between the two notes: ( C4 q, C4 q ).' },
  { feature: 'Triplets', snippet: 'C4 8 3 D4 8', instead: 'Write the notes in the nearest binary rhythm.' },
  { feature: 'Grace notes', snippet: 'grace C4', instead: 'Write it as a short note (32) before the main note and shorten the main note to make room.' },
]

export type ErrorGuide = { message: string, meaning: string, fix: string }

/** The messages people meet most often, in plain words. */
export const ERROR_GUIDE: ErrorGuide[] = [
  {
    message: 'Measure exceeds 4/4. Add a bar separator (;) or shorten durations.',
    meaning: 'A bar holds more than the time signature allows.',
    fix: 'Add up the durations. Remember that a duration only applies to its own note, so C4 h, D4, E4 q, F4 q is half + three quarters.',
  },
  {
    message: '1 measure(s) are rhythmically incomplete and will be padded with rests in MusicXML.',
    meaning: 'A bar is shorter than the time signature. This is a warning, not an error.',
    fix: 'Add a note or rest if you meant a full bar. Otherwise ignore it; the bar is filled with rests.',
  },
  {
    message: 'Expected a note like C4, a rest, or a chord like :Cmaj7.',
    meaning: 'A word was not recognised: a typo, a missing octave number, or syntax that is not supported (q., ties).',
    fix: 'Check the octave number on every note and see the "Not supported yet" list below.',
  },
  {
    message: 'Duration token must follow a note or rest.',
    meaning: 'A duration such as q or 8 appeared where no note or rest came just before it.',
    fix: 'Put the duration directly after its note: C4 q, not C4, q.',
  },
  {
    message: 'Unsupported chord symbol after :. Try :Cmaj7 or :G7.',
    meaning: 'The chord reader could not understand the symbol.',
    fix: 'See the chord table above. Remove parentheses and spaces.',
  },
  {
    message: 'Slur start must be closed with ).',
    meaning: 'A ( has no matching ).',
    fix: 'Close every slur. Keep each slur inside one bar.',
  },
  {
    message: 'Unknown @key "H major"; MusicXML will use no key signature.',
    meaning: 'The key was not understood, so no key signature is drawn.',
    fix: 'Use a tonic A to G, an optional # or b, and a mode: D dorian, Bb minor.',
  },
  {
    message: 'Left hand has 2 measures but the right hand has 3; the shorter staff is padded with rests.',
    meaning: 'The two hands have a different number of bars.',
    fix: 'Count the semicolons in each hand.',
  },
  {
    message: 'Left hand: Unknown motif "theme".',
    meaning: 'A section name was used in the left hand. Only @motif phrases are shared between hands.',
    fix: 'Define the phrase with @motif and use that.',
  },
]
