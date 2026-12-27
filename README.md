# ori-math: המעלית של אורי (Ori's elevator)

A math game for Ori (second grade) on a tablet. A mine with 100 floors is a vertical number line; Ori rides an elevator in it.
It replaces the first attempt (pull request 1, buckets up to 10).

## How it plays
- **Home** is the mine seen from outside. Every row is a ten with its own rock; every floor he finds opens in the wall and lights up.
- **Trip:** six tasks. A sign on top asks, always in the same place. Three pickaxes per task.
- **Drag tasks** (find a number): Ori drags the elevator, or taps ▲▼, and digs. On the first level nearly all the numbers are written
  on the wall; later every second one, then fives and tens, then only tens.
- **Keypad tasks** (equal jumps, adding, subtracting): he works out the floor and types it, and the elevator rides there. All the numbers are written.
- **Off for now:** before/after and "belongs to a segment", the questions in words. A parent can turn them on in ⚙.
- **A miss** shows the number of the floor he is really on, and the number stays on the wall. After two misses there is a short
  hint. After three the elevator shows the way in steps: to the ten first, tens before ones.
- **What stays:** a floor found on the first try gets a diamond, otherwise a torch. Every 5 floors give an item.
- **⚙ for parents:** which skills are on, the level now and the hardest one allowed, results, last mistakes, sounds, voice.

The level of each skill moves by itself: up after 4 of the last 5 on the first try, down after 3 misses in the last 4.

## Files
- `js/tasks.js` tasks, levels, hints, and which numbers are written. No drawing, so it runs in node. **Content and texts are here.**
- `js/app.js` screens and the game. `js/draw.js` signs, buttons, slots (**colours and textures of the interface: `LOOK`**).
- `js/mine.js` the block world: the home set, the shaft, digging, light (**the rock of every ten: `TEN`**). `js/figures.js` Ori, Charlie, the elevator.
- `js/vox.js` the block engine (WebGL2) and its pixel textures, first made for the reading app's sketches. `js/icons.js` made from `img/*.svg`.
- `js/sound.js` sounds, made in code. `sw.js` keeps every file for use with no internet (add new files to its list).
- `img/` comes from the art of the reading app (ori-tablet). Font: Rubik, SIL Open Font License (`fonts/OFL.txt`).

The picture gets less sharp by itself on a slow device; `?q=0.5` fixes it by hand. With no WebGL2 there is a simple flat picture.

Saved on the tablet only, in `localStorage["ori.lift.v1"]`.

## Tests
    node test/tasks.test.js
    node test/play.js <node_modules with playwright-core and @sparticuz/chromium> <folder for pictures> [part]
