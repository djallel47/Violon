# Le violon par positions

A violin practice app. Plain HTML, CSS and JavaScript: no build step. Change a file, commit it, and GitHub Pages publishes it within a few minutes.

## Add a piece of music

1. Create `pieces/my-piece.json` (lowercase letters, digits and dashes only).
2. Add `"my-piece"` to the list in `pieces/index.json`. The order of the list is the order in the menu.

**Never rename a piece's file once it is online.** Its name is what everyone's results are filed under. You can change the title inside whenever you like.

```json
{
  "title": { "fr": "Mon morceau", "en": "My piece" },
  "by": { "fr": "Chanson populaire", "en": "Folk song" },
  "group": { "fr": "Débutant", "en": "Beginner" },
  "marking": "Allegretto",
  "key": "D",
  "time": "4/4",
  "tempo": 90,
  "unit": 4,
  "lines": [
    "nD4 E4 F4 G4 | A4:2 A4:2 | (B4:8 A4:8) G4 F4 E4 | D4:2. r"
  ]
}
```

`title`, `key` and `lines` are required. `by`, `group` (a heading in the menu) and `marking` are optional.
`tempo` is in quarter notes per minute. `unit` is the length of a note written without one: 4 = quarter, 8 = eighth.
Each entry of `lines` is one line of the printed sheet; players can practise it on its own.

| Write | Meaning |
|---|---|
| `A4` | A note: letter and octave. Open strings are `G3 D4 A4 E5`. The key's sharps and flats are applied for you. |
| `C#5` `Bb4` `C=5` | Sharp, flat or natural that is not in the key. Write it on every note it applies to, even later in the same bar. |
| `A4:2` | Length: `1` whole, `2` half, `4` quarter, `8` eighth, `16` sixteenth. |
| `A4:4.` `A4:8t` | Dotted. Triplet. |
| `r` `r:2` | Rest. |
| `nA4` `vA4` | Down bow. Up bow. |
| `(A4 B4)` | Slur. |
| `A4:2~ A4:4` | Tie. |
| `A4^4` | Choose the finger, 0 to 4. Otherwise it is worked out, with open strings in 1st position. |
| `p3` | From here on, 3rd position (`p1` to `p7`). |
| `_F5 _D5` | Keep the 1st finger down under these notes. |
| `\|` `\|:` `:\|` `:\|:` | Bar line, start repeat, end repeat, both. First and second endings are not supported: write the repeat out in full. |

Keys: `C G D A E B F# F Bb Eb Ab` and minor `Am Em Bm F#m C#m Dm Gm Cm Fm`. Time: `4/4`, `3/4`, `6/8`, `C`, `C|` and so on.

If a file has a mistake, only that piece is left out, and the reason is shown at the bottom of the music menu. Bars with the wrong number of beats are listed in the browser's console.

## Change the app without losing anyone's progress

Progress lives in each player's browser, not in these files, so publishing a new version never touches it. The rules are at the top of `js/storage.js`:

- Never change `KEY`.
- New setting or new kind of progress: add it to `DEFAULTS`.
- Renaming or reshaping saved data: raise `VERSION` and add a step to `UPGRADES`.
- Keep the same web address. A new address starts empty; players can move with *Sauvegarder mes progrès* and *Restaurer*.

The app keeps a spare copy of the progress, made daily and before each upgrade, and uses it if the main one is damaged.

## Where things are

| File | What it does |
|---|---|
| `index.html` | The page. French text is in `data-fr` and `data-fra`. |
| `css/app.css` | Look and layout. Colours are at the top. |
| `js/storage.js` | Settings, progress, upgrades |
| `js/theory.js` | Notes, keys, positions, names |
| `js/detect.js`, `js/mic.js` | Pitch detection and the microphone |
| `js/pieces.js` | Reads the pieces, music menu |
| `js/exercises.js` | Scales, arpeggios and other exercises |
| `js/board.js`, `js/staff.js`, `js/glyphs.js` | Fingerboard, sheet music, music symbols |
| `js/follow.js` | Follows the player and judges each note |
| `js/sound.js`, `sounds/` | Plays notes and pieces aloud, with the recorded instruments |
| `js/strings.js` | Metronome and open strings |
| `js/progress.js` | Practice time, results, backup |
| `js/ui.js` | Buttons, menus, start |
| `sw.js`, `manifest.webmanifest` | Offline use and home-screen icon. Nothing to change here. |

The app must be opened from a web address. To try it on your computer: `python3 -m http.server` in this folder, then `http://localhost:8000`.
