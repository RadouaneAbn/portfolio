# Portfolio

A one-page personal portfolio. Four fixed panels (About, Projects, Skills, Contact) sit on top of a full-screen Conway's Game of Life. Scrolling jumps from one section to the next with a glitch animation.

Plain HTML, CSS and JavaScript: no build step, no dependencies. Open `index.html` directly in a browser.

## Status

Update this section as things change.

- Committed: page, section jumps, chaotic patterns, both glitch animations, ember look. Nothing has been pushed.
- **Not committed yet:** the change from horizontal to vertical glitches (`css/style.css`, `js/background.js`). The user has not yet confirmed that they like it.
- **Next step:** replace the placeholder content. All text in `[brackets]` in `index.html` is a placeholder, and the `example.com` links are too. The user still has to provide: name and short bio, projects (name, description, technologies, link), skills, contact links. Ask whether their email should be public before putting it on the page.

## Files

| File | Role |
|---|---|
| `index.html` | The four sections, the menu and the canvas |
| `css/style.css` | All styles. Colors and durations are variables in `:root` |
| `js/life.js` | The simulation, without drawing: `Life` (grid and rules), `SCENES` (pattern per section), `Scene` (seeding) |
| `js/sections.js` | Wheel, touch, keyboard and menu navigation, and the panel glitch |
| `js/background.js` | Draws the cells on the canvas, and the background glitch |
| `fonts/` | Pixelify Sans for headings, stored locally, with its license |

## How it works

**Script order matters:** `life.js`, then `sections.js`, then `background.js`. They are classic scripts, so that the page also works from `file://`. `background.js` uses globals from `life.js` and needs `sections.js` to have marked the `.active` section.

**Navigation (`sections.js`)**
- Sections are stacked, and only `.active` is visible. The page itself does not scroll.
- One gesture moves one section. Trackpads keep sending shrinking wheel events after a flick, so an event only counts after a pause or when it is a new, strong push.
- A panel taller than the screen scrolls to its end before the next jump.
- On a change, it fires a `sectionchange` event on `window`, and `background.js` starts the new pattern.
- Without JavaScript the page is a normal scrolling page (the `.js` class on `<html>` enables the stacked layout).

**Patterns (`life.js`)**
- About: R-pentominoes. Projects: acorns. Skills: rabbits mirrored in four corners. Contact: gliders flying inward.
- Starting positions are random. Extra seeds are added regularly, and when activity gets low, because Life settles down by itself.
- `Life.age` drives the look: above 0 is how long a cell has lived, below 0 is how long ago it died (for the trail).
- Anything that touches the hidden border is erased as a whole, so gliders leave no debris there.

**Look (`background.js`)**
- `STAGES` maps cell age to color and glow. Each stage is painted once as a sprite and then copied.

**Glitches**
- Panels: CSS keyframes `glitch-panel`, `glitch-a` and `glitch-b` in `style.css`. `sections.js` adds two colored copies of the panel (`.ghost`) during the jump and then removes them. The new panel plays the same animation in reverse.
- Background: `drawGlitch` cuts the canvas into vertical strips and moves from the old picture to the new one. The simulation pauses meanwhile.

## Where to tune things

| What | Where |
|---|---|
| Panel glitch duration | `--jump` in `style.css` |
| Background glitch duration | `--background-glitch` in `style.css` |
| Cell colors | `--cell-*` in `style.css` |
| Glow strength | `glow` in `STAGES`, `background.js` |
| Game speed | `GENERATIONS_PER_SECOND` in `background.js` |
| How busy a pattern is | `area` and `every` in `SCENES`, `life.js` (lower is busier) |

Keep both durations in `ms`: the JavaScript reads the number from the CSS.

## The user's choices

- Warm colors on a dark background, with cells that are not too bright or glowing. They asked for less glow, then slightly darker colors. They tried a darker `--cell-newborn` (`#c48d48`) and went back to `#d9aa65`.
- Fixed panels, not draggable windows.
- They edit values by hand between requests. `--jump: 100ms` and `GENERATIONS_PER_SECOND = 20` differ from what Claude set (600ms and 10) and were kept as their choice. Read the current files before editing, and do not reset values.
- They like to see a change before it is committed. Commit when they ask.

## Things to preserve

- Visitors with `prefers-reduced-motion` get a still background and instant section changes.
- Avoid bright full-screen flashes in the glitches (photosensitive visitors).
- Text must stay readable: panels and the menu have a nearly opaque background because cells pass behind them.
- Cells are smaller on narrow screens, and the menu moves to the bottom.

## Testing

There is no test suite in the repo. Changes were checked with temporary scripts in headless Google Chrome, using simulated input and screenshots. Not tested yet: Firefox, Safari, a real phone, a real trackpad.

- For a screenshot of a settled page, add `--force-prefers-reduced-motion`. Otherwise the screenshot may catch an animation midway.
- `life.js` exports its classes for Node, so the simulation can be tested without a browser. Known values: an R-pentomino has 116 cells at generation 1103, an acorn 633 at generation 5206 (on a grid large enough that nothing reaches the edge).
