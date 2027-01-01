# ori-math: המעלית של אורי (Ori's elevator)

A math game for Ori (second grade) on a tablet. A mine with 100 floors is a vertical number line; Ori rides an elevator in it.
It replaces the first attempt (pull request 1, buckets up to 10).

## How it plays
One frame for every screen: the words on the right, the mine on the left, one green button. Nothing moves and nothing sounds until Ori does something.
- **Home:** the mine from outside. What he found shines in the rock: one place for every floor.
- **Trip:** six questions, always in the same place on the cream panel.
- **Find a number:** big arrows on both sides of the elevator, one press is one floor, holding goes on; or drag the elevator. Then dig.
  An amber pointer shows the floor. About a third of the floors have a number, fewer as the level goes up; every floor has a line, to count from.
- **Equal jumps, adding, subtracting:** he types the answer and the elevator rides there. Tens and fives are written.
- **Off for now:** before/after and "belongs to a segment", the questions in words. A parent can turn them on.
- **A miss** shows the number of the floor he is really on. After two a short hint. After three the elevator shows the way: from the nearest number he sees, or to the ten first and tens before ones.
- A floor found on the first try gets a diamond, otherwise a torch. No computer voice.
- **For parents** (a long press on the sliders button): which skills are on, the level now and the hardest one allowed, results, last mistakes, sounds.

The level of each skill moves by itself: up after 4 of the last 5 on the first try, down after 3 misses in the last 4.

## Files
- `js/tasks.js` questions, levels, hints, and which numbers are written. No drawing, so it runs in node. **Content and texts are here.**
- `js/app.js` screens and the game. `style.css` **the colours, sizes and places of everything that is read and pressed.**
- `js/mine.js` the block world (**its whole palette: `STONE`**). `js/figures.js` Ori, Charlie, the elevator.
- `js/vox.js` the block engine (WebGL2). `js/icons.js` pixel items as boxes. `js/sound.js` sounds, made in code.
- `sw.js` keeps every file for use with no internet (add new files to its list).
- `index.html`, `ORI_HOME`: the address of a page with all the games. When it is set, the home screen gets the home button too.
- Fonts: Alef and Rubik, SIL Open Font License (`fonts/OFL*.txt`).

The picture gets less sharp by itself on a slow device; `?q=0.5` fixes it by hand. With no WebGL2 there is a simple flat picture.

Saved on the tablet only, in `localStorage["ori.lift.v1"]`.

## Tests
    node test/tasks.test.js
    node test/play.js <node_modules with playwright-core and @sparticuz/chromium> <folder for pictures> [part]
