# Changelog

## Unreleased

### Added

- On phones, play, metronome and tempo stay docked at the bottom of the screen, and the neck follows the sounding note.
- Quiz: progress bar, "Show answer", a list of what you missed, a "Practise missed" round, and your best score.
- The standalone site remembers your settings, tempo and best scores. A shared link still shows exactly what it says.

### Fixed

- On phones the quiz question was off screen while you looked for the answer. It now stays above the neck.
- Starting a quiz with the metronome on left it clicking with no way to stop it.
- Switching the metronome during playback restarted the scale.
- A failed "Copy link" said nothing.
- Uneven gaps under the control labels on wide screens.

## 2.0.0

### Added

- Vertical neck for narrow spaces. The component measures its own width, so it works embedded in a column as well as full screen.
- Nine more scales: major pentatonic, blues, harmonic minor, melodic minor, Dorian, Phrygian, Lydian, Mixolydian and Locrian.
- Scale degree labels, with the root ringed.
- Tap a note to hear it, and play the selected positions in time.
- Note and degree quizzes.
- Shareable links on the standalone site.
- Props: `headingLevel`, `showTitle`, `standalone`, `orientation`, `defaultRoot`, `defaultScale`, `defaultPositions`, `className`.
- The scale engine is exported.

### Fixed

- Major and minor positions now follow the CAGED shapes. Version 1 reused the pentatonic boxes, which left notes out of every seven-note position.
- Notes sat between the strings instead of on them.
- Positions cut off by the nut or the last fret were missing their partial notes.
- Text contrast now meets WCAG AA, including white text on the orange selected buttons.
- Every input has a label. The component renders no `<main>` and no global styles.
- Two copies on one page no longer share state.

### Changed

- Styles ship as `scale-slayer/style.css` instead of inline styles. Import it once.
- Tone.js was replaced with a small Web Audio engine. The package went from 438 kB to about 38 kB.
- The metronome has an accented first beat.
