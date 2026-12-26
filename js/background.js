// Draws the Game of Life on the full-screen canvas behind the page.
(() => {
  const GENERATIONS_PER_SECOND = 10;
  const GLITCH_FRAME = 45; // ms each torn picture stays on screen

  const canvas = document.getElementById('life');
  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(document.documentElement);
  const cellColor = styles.getPropertyValue('--cell').trim();
  const dyingColor = styles.getPropertyValue('--cell-dying').trim();
  const glitchColors = ['--glitch-a', '--glitch-b'].map((name) => styles.getPropertyValue(name).trim());
  const glitchTime = parseFloat(styles.getPropertyValue('--background-glitch'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let scene;
  let cellSize;
  let width = 0;
  let height = 0;
  let lastStep = 0;
  let glitch = null; // { before, after, start, lastFrame } while it runs

  function setup() {
    const newWidth = canvas.clientWidth;
    const newHeight = canvas.clientHeight;
    if (newWidth === width && newHeight === height) return;
    width = newWidth;
    height = newHeight;

    // Smaller cells on phones, so the patterns have room to grow.
    cellSize = Math.max(5, Math.min(10, Math.floor(width / 64)));

    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    startScene();
  }

  // Each section has its own pattern, and it starts differently every time.
  function startScene() {
    const section = document.querySelector('main > section.active');
    scene = new Scene(section.id, Math.ceil(width / cellSize), Math.ceil(height / cellSize));
    glitch = null;
    draw();
  }

  function changeScene() {
    const before = copyCanvas();
    startScene();
    if (reducedMotion.matches) return;
    glitch = { before, after: copyCanvas(), start: performance.now(), lastFrame: -Infinity };
  }

  function copyCanvas() {
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    return copy;
  }

  // Cut the screen into bands and push them sideways, each with a colored
  // ghost. As progress goes from 0 to 1, more bands show the new pattern and
  // they move less.
  function drawGlitch(progress) {
    const scale = canvas.width / width;
    const randomShift = (cells) => Math.round((Math.random() * 2 - 1) * cells) * cellSize;
    ctx.clearRect(0, 0, width, height);

    for (let y = 0; y < height;) {
      const bandHeight = Math.min(cellSize * (2 + Math.floor(Math.random() * 10)), height - y);
      const picture = Math.random() < progress ? glitch.after : glitch.before;
      const shift = randomShift(24 * (1 - progress));
      const drawBand = (x) => ctx.drawImage(
        picture,
        0, y * scale, canvas.width, bandHeight * scale,
        x, y, width, bandHeight
      );

      drawBand(shift + randomShift(6));
      ctx.globalCompositeOperation = 'source-atop'; // color only the cells
      ctx.fillStyle = glitchColors[Math.floor(Math.random() * glitchColors.length)];
      ctx.fillRect(0, y, width, bandHeight);
      ctx.globalCompositeOperation = 'source-over';
      drawBand(shift);
      y += bandHeight;
    }
  }

  function draw() {
    const { life } = scene;
    ctx.clearRect(0, 0, width, height);
    for (let y = PADDING; y < life.rows - PADDING; y++) {
      for (let x = PADDING; x < life.cols - PADDING; x++) {
        const i = y * life.cols + x;
        if (life.cells[i]) ctx.fillStyle = cellColor;
        else if (life.previous[i]) ctx.fillStyle = dyingColor;
        else continue;
        ctx.fillRect((x - PADDING) * cellSize, (y - PADDING) * cellSize, cellSize - 1, cellSize - 1);
      }
    }
  }

  // The browser stops calling this while the tab is hidden.
  function frame(time) {
    requestAnimationFrame(frame);

    if (glitch) {
      const progress = (time - glitch.start) / glitchTime;
      if (progress >= 1) {
        glitch = null;
        draw();
      } else if (time - glitch.lastFrame >= GLITCH_FRAME) {
        glitch.lastFrame = time;
        drawGlitch(Math.max(progress, 0));
      }
      return; // the simulation waits until the glitch is over
    }

    if (!reducedMotion.matches && time - lastStep >= 1000 / GENERATIONS_PER_SECOND) {
      lastStep = time;
      scene.step();
      draw();
    }
  }

  setup();
  window.addEventListener('resize', setup);
  window.addEventListener('sectionchange', changeScene);
  requestAnimationFrame(frame);
})();
