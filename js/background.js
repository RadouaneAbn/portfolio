// Draws the Game of Life on the full-screen canvas behind the page.
(() => {
  const GENERATIONS_PER_SECOND = 20;
  const GLITCH_FRAME = 45; // ms each torn picture stays on screen

  const canvas = document.getElementById('life');
  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(document.documentElement);
  const color = (name) => styles.getPropertyValue(name).trim();

  // How a living cell looks until it reaches maxAge. glow is the strength of
  // the light around it.
  const STAGES = [
    { maxAge: 1, color: color('--cell-newborn'), glow: 0.1 },
    { maxAge: 3, color: color('--cell-young'), glow: 0.08 },
    { maxAge: 10, color: color('--cell-adult'), glow: 0.05 },
    { maxAge: 40, color: color('--cell-old'), glow: 0 },
    { maxAge: MAX_AGE, color: color('--cell-ancient'), glow: 0 },
  ];
  const glowColor = color('--cell-glow');
  const GLOW_SIZE = 7; // width of the light, in cells
  const glitchColors = [color('--glitch-a'), color('--glitch-b')];
  const glitchTime = parseFloat(styles.getPropertyValue('--background-glitch'));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let scene;
  let cellSize;
  let sprites; // one { cell, glow } per stage, drawn once and then copied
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
    sprites = STAGES.map((stage) => ({
      cell: makeSprite(cellSize, scale, (sprite) => paintCell(sprite, stage.color)),
      glow: stage.glow && makeSprite(cellSize * GLOW_SIZE, scale, (sprite, size) => {
        const light = sprite.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        light.addColorStop(0, glowColor);
        light.addColorStop(1, 'transparent');
        sprite.globalAlpha = stage.glow;
        sprite.fillStyle = light;
        sprite.fillRect(0, 0, size, size);
      }),
    }));
    startScene();
  }

  function makeSprite(size, scale, paint) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = Math.ceil(size * scale);
    const spriteCtx = sprite.getContext('2d');
    spriteCtx.scale(sprite.width / size, sprite.height / size);
    paint(spriteCtx, size);
    return sprite;
  }

  // A small raised tile: lit from the top left, shaded at the bottom right.
  function paintCell(sprite, fill) {
    const size = cellSize - 1; // leaves a gap between cells
    sprite.fillStyle = fill;
    sprite.fillRect(0, 0, size, size);

    const shade = sprite.createLinearGradient(0, 0, size, size);
    shade.addColorStop(0, 'rgb(255 255 255 / 22%)');
    shade.addColorStop(0.5, 'transparent');
    shade.addColorStop(1, 'rgb(0 0 0 / 30%)');
    sprite.fillStyle = shade;
    sprite.fillRect(0, 0, size, size);

    sprite.fillStyle = 'rgb(255 255 255 / 30%)';
    sprite.fillRect(0, 0, size, 1);
    sprite.fillRect(0, 0, 1, size);
    sprite.fillStyle = 'rgb(0 0 0 / 35%)';
    sprite.fillRect(0, size - 1, size, 1);
    sprite.fillRect(size - 1, 0, 1, size);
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

  // Cut the screen into vertical strips and push them up or down, each with a colored
  // ghost. As progress goes from 0 to 1, more strips show the new pattern and
  // they move less.
  function drawGlitch(progress) {
    const scale = canvas.width / width;
    const randomShift = (cells) => Math.round((Math.random() * 2 - 1) * cells) * cellSize;
    ctx.clearRect(0, 0, width, height);

    for (let x = 0; x < width;) {
      const stripWidth = Math.min(cellSize * (2 + Math.floor(Math.random() * 10)), width - x);
      const picture = Math.random() < progress ? glitch.after : glitch.before;
      const shift = randomShift(24 * (1 - progress));
      const drawStrip = (y) => ctx.drawImage(
        picture,
        x * scale, 0, stripWidth * scale, canvas.height,
        x, y, stripWidth, height
      );

      drawStrip(shift + randomShift(6));
      ctx.globalCompositeOperation = 'source-atop'; // color only the cells
      ctx.fillStyle = glitchColors[Math.floor(Math.random() * glitchColors.length)];
      ctx.fillRect(x, 0, stripWidth, height);
      ctx.globalCompositeOperation = 'source-over';
      drawStrip(shift);
      x += stripWidth;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    // Trails: dead cells shrink and fade out.
    ctx.fillStyle = STAGES[3].color;
    forEachCell((age, x, y) => {
      if (age >= 0) return;
      const left = 1 + age / (TRAIL_LENGTH + 1); // from almost 1 down to 0
      const size = (cellSize - 1) * (0.4 + 0.6 * left);
      const inset = (cellSize - 1 - size) / 2;
      ctx.globalAlpha = 0.5 * left;
      ctx.fillRect(x + inset, y + inset, size, size);
    });
    ctx.globalAlpha = 1;

    // Light adds up where many young cells are close together.
    const glowOffset = (cellSize * (GLOW_SIZE - 1)) / 2;
    ctx.globalCompositeOperation = 'lighter';
    forEachCell((age, x, y) => {
      if (age <= 0) return;
      const { glow } = spriteFor(age);
      if (glow) ctx.drawImage(glow, x - glowOffset, y - glowOffset, cellSize * GLOW_SIZE, cellSize * GLOW_SIZE);
    });
    ctx.globalCompositeOperation = 'source-over';

    forEachCell((age, x, y) => {
      if (age > 0) ctx.drawImage(spriteFor(age).cell, x, y, cellSize, cellSize);
    });
  }

  function spriteFor(age) {
    return sprites[STAGES.findIndex((stage) => age <= stage.maxAge)];
  }

  // Calls visit(age, x, y) for every visible cell that is not empty.
  function forEachCell(visit) {
    const { life } = scene;
    for (let row = PADDING; row < life.rows - PADDING; row++) {
      for (let col = PADDING; col < life.cols - PADDING; col++) {
        const age = life.age[row * life.cols + col];
        if (age) visit(age, (col - PADDING) * cellSize, (row - PADDING) * cellSize);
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
