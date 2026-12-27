# ori-math: המעלית של אורי (Ori's elevator)

A math game for Ori (second grade) on a tablet. A mine with 100 floors is a vertical number line; Ori rides an elevator in it.
It replaces the first attempt (pull request 1, buckets up to 10).

## How it plays
- **Trip:** six tasks. A sign on top asks, always in the same place. Three pickaxes per task.
- **Drag tasks** (find a number, before/after, belongs to a segment): only the tens are written on the line. Ori drags the
  elevator, or taps ▲▼, and digs.
- **Keypad tasks** (equal jumps, adding, subtracting): he works out the floor, types it, and the elevator rides there.
- **A miss** shows the number of the floor he is really on, and the number stays on the line. After two misses there is a short
  hint. After three the elevator shows the way in steps: to the ten first, tens before ones.
- **What stays:** a floor found on the first try gets a diamond, otherwise a torch. Every 5 floors give an item.
- **⚙ for parents:** which skills are on, the level now and the hardest one allowed, results, last mistakes, voice.

The level of each skill moves by itself: up after 4 of the last 5 on the first try, down after 3 misses in the last 4.

## Files
- `js/tasks.js` tasks, levels, hints. No drawing, so it runs in node. **Content and texts are here.**
- `js/app.js` screens. `js/draw.js` SVG helpers. `sw.js` keeps every file for use with no internet (add new files to its list).
- `img/` comes from the art of the reading app (ori-tablet). Font: Rubik, SIL Open Font License (`fonts/OFL.txt`).

Saved on the tablet only, in `localStorage["ori.lift.v1"]`.

## Tests
    node test/tasks.test.js
    node test/play.js <node_modules with playwright-core and @sparticuz/chromium> <folder for pictures>
