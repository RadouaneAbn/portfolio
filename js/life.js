// Conway's Game of Life (B3/S23) on a fixed grid. No drawing here.
const MAX_AGE = 100;
const TRAIL_LENGTH = 7; // generations a dead cell is remembered

class Life {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.cells = new Uint8Array(cols * rows);
    this.previous = new Uint8Array(cols * rows);
    // Above 0: generations a cell has been alive. Below 0: generations since
    // it died. 0: empty.
    this.age = new Int8Array(cols * rows);
    this.activity = 0; // cells that differ from two generations ago
  }

  // flipX and flipY mirror the pattern.
  stamp(pattern, left, top, flipX = false, flipY = false) {
    const height = pattern.length;
    const width = pattern[0].length;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pattern[y][x] !== 'O') continue;
        const px = left + (flipX ? width - 1 - x : x);
        const py = top + (flipY ? height - 1 - y : y);
        this.cells[py * this.cols + px] = 1;
      }
    }
  }

  step() {
    const { cols, rows, age, cells: now, previous: next } = this;
    let activity = 0;
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        const n =
          now[i - cols - 1] + now[i - cols] + now[i - cols + 1] +
          now[i - 1] + now[i + 1] +
          now[i + cols - 1] + now[i + cols] + now[i + cols + 1];
        const alive = n === 3 || (n === 2 && now[i]) ? 1 : 0;
        // Before we overwrite it, next still holds two generations ago.
        if (alive !== next[i]) activity++;
        next[i] = alive;

        if (alive) age[i] = age[i] > 0 ? Math.min(age[i] + 1, MAX_AGE) : 1;
        else if (age[i] > 0) age[i] = -1;
        else if (age[i] < 0) age[i] = age[i] > -TRAIL_LENGTH ? age[i] - 1 : 0;
      }
    }
    this.cells = next;
    this.previous = now;
    this.activity = activity;
    this.clearEdges();
  }

  // Remove anything that reaches the edge as a whole. Otherwise gliders would
  // crash into the border and leave debris that could drift back.
  clearEdges() {
    const { cols, rows } = this;
    for (let x = 1; x < cols - 1; x++) {
      this.erase(x, 1);
      this.erase(x, rows - 2);
    }
    for (let y = 1; y < rows - 1; y++) {
      this.erase(1, y);
      this.erase(cols - 2, y);
    }
  }

  // Erase a live cell and every live cell connected to it.
  erase(x, y) {
    if (!this.cells[y * this.cols + x]) return;
    this.cells[y * this.cols + x] = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) this.erase(x + dx, y + dy);
    }
  }
}

const R_PENTOMINO = [
  '.OO',
  'OO.',
  '.O.',
];

const ACORN = [
  '.O.....',
  '...O...',
  'OO..OOO',
];

const RABBITS = [
  'O...OOO',
  'OOO..O.',
  '.O.....',
];

// Flies down and to the right.
const GLIDER = [
  '.O.',
  '..O',
  'OOO',
];

// One scene per section, by section id.
//   area:     one starting seed for every this many cells of screen
//   every:    generations between extra seeds, which keep the chaos going
//   warmUp:   generations to run before showing, so there is something to see
//   mirrored: repeat each seed in all four corners, for symmetric chaos
//   inward:   turn each seed towards the center instead of randomly
const SCENES = {
  about: { seed: R_PENTOMINO, area: 3500, every: 200, warmUp: 120 },
  projects: { seed: ACORN, area: 7000, every: 400, warmUp: 200 },
  skills: { seed: RABBITS, area: 20000, every: 400, warmUp: 150, mirrored: true },
  contact: { seed: GLIDER, area: 700, every: 10, warmUp: 60, inward: true },
};

const PADDING = 8;       // hidden cells around the screen, where gliders vanish
const QUIET_ACTIVITY = 30; // below this almost everything has settled

class Scene {
  constructor(name, visibleCols, visibleRows) {
    this.settings = SCENES[name];
    this.life = new Life(visibleCols + PADDING * 2, visibleRows + PADDING * 2);
    this.generation = 0;

    const seeds = Math.max(1, Math.round((visibleCols * visibleRows) / this.settings.area));
    for (let i = 0; i < seeds; i++) this.addSeed();
    for (let i = 0; i < this.settings.warmUp; i++) this.step();
  }

  step() {
    this.life.step();
    this.generation++;
    const due = this.generation % this.settings.every === 0;
    if (due || this.life.activity < QUIET_ACTIVITY) this.addSeed();
  }

  addSeed() {
    const { life } = this;
    const { seed, mirrored, inward } = this.settings;
    const width = seed[0].length;
    const height = seed.length;

    // Avoid the middle of the screen, where the panel would hide it.
    let x, y;
    do {
      x = Math.random();
      y = Math.random();
    } while (Math.abs(x - 0.5) < 0.25 && Math.abs(y - 0.5) < 0.3);

    const left = PADDING + Math.floor(x * (life.cols - PADDING * 2 - width));
    const top = PADDING + Math.floor(y * (life.rows - PADDING * 2 - height));
    const flipX = inward ? x > 0.5 : Math.random() < 0.5;
    const flipY = inward ? y > 0.5 : Math.random() < 0.5;
    life.stamp(seed, left, top, flipX, flipY);

    if (mirrored) {
      const right = life.cols - width - left;
      const bottom = life.rows - height - top;
      life.stamp(seed, right, top, !flipX, flipY);
      life.stamp(seed, left, bottom, flipX, !flipY);
      life.stamp(seed, right, bottom, !flipX, !flipY);
    }
  }
}

if (typeof module !== 'undefined') module.exports = { Life, Scene, SCENES, R_PENTOMINO, ACORN, RABBITS, PADDING };
