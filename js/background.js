// Draws the Game of Life on the full-screen canvas behind the page.
(() => {
  const GENERATIONS_PER_SECOND = 10;

  const canvas = document.getElementById('life');
  const ctx = canvas.getContext('2d');
  const styles = getComputedStyle(document.documentElement);
  const cellColor = styles.getPropertyValue('--cell').trim();
  const dyingColor = styles.getPropertyValue('--cell-dying').trim();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  let scene;
  let cellSize;
  let width = 0;
  let height = 0;
  let lastStep = 0;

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
    draw();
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
    if (!reducedMotion.matches && time - lastStep >= 1000 / GENERATIONS_PER_SECOND) {
      lastStep = time;
      scene.step();
      draw();
    }
    requestAnimationFrame(frame);
  }

  setup();
  window.addEventListener('resize', setup);
  window.addEventListener('sectionchange', startScene);
  requestAnimationFrame(frame);
})();
