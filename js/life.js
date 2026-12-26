// Conway's Game of Life (B3/S23) on a fixed grid. No drawing here.
class Life {
  constructor(cols, rows) {
    this.cols = cols;
    this.rows = rows;
    this.cells = new Uint8Array(cols * rows);
    this.previous = new Uint8Array(cols * rows);
  }

  // rotated = turned 180 degrees, so a gun fires the opposite way.
  stamp(pattern, left, top, rotated = false) {
    const height = pattern.length;
    const width = pattern[0].length;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pattern[y][x] !== 'O') continue;
        const px = left + (rotated ? width - 1 - x : x);
        const py = top + (rotated ? height - 1 - y : y);
        this.cells[py * this.cols + px] = 1;
      }
    }
  }

  step() {
    const { cols, rows, cells: now, previous: next } = this;
    next.fill(0);
    for (let y = 1; y < rows - 1; y++) {
      for (let x = 1; x < cols - 1; x++) {
        const i = y * cols + x;
        const n =
          now[i - cols - 1] + now[i - cols] + now[i - cols + 1] +
          now[i - 1] + now[i + 1] +
          now[i + cols - 1] + now[i + cols] + now[i + cols + 1];
        next[i] = n === 3 || (n === 2 && now[i]) ? 1 : 0;
      }
    }
    this.cells = next;
    this.previous = now;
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

// Fires a glider down and to the right every 30 generations.
const GOSPER_GUN = [
  '........................O...........',
  '......................O.O...........',
  '............OO......OO............OO',
  '...........O...O....OO............OO',
  'OO........O.....O...OO..............',
  'OO........O...O.OO....O.O...........',
  '..........O.....O.......O...........',
  '...........O...O....................',
  '............OO......................',
];

const PADDING = 8; // hidden cells around the screen, where gliders vanish
const MARGIN = 3;  // gap between a gun and the screen edge

// One gun top-left firing down-right, one bottom-right firing up-left.
function createScene(visibleCols, visibleRows) {
  const life = new Life(visibleCols + PADDING * 2, visibleRows + PADDING * 2);
  const inset = PADDING + MARGIN;
  life.stamp(GOSPER_GUN, inset, inset);
  if (hasRoomForTwoGuns(visibleCols, visibleRows)) {
    life.stamp(
      GOSPER_GUN,
      life.cols - inset - GOSPER_GUN[0].length,
      life.rows - inset - GOSPER_GUN.length,
      true
    );
  }
  return life;
}

// On nearly square screens each stream would hit the other gun or stream.
// The limits were found by simulating many screen sizes.
function hasRoomForTwoGuns(cols, rows) {
  const difference = cols - rows;
  return difference < -5 || difference > 60;
}

if (typeof module !== 'undefined') module.exports = { Life, createScene, hasRoomForTwoGuns, GOSPER_GUN, PADDING };
