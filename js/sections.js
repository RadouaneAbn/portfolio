// Shows one section at a time. One scroll, swipe or key press jumps to the
// next or previous section; style.css does the animation.
(() => {
  const GESTURE_GAP = 150;    // a pause this long (ms) ends a wheel gesture
  const MOUSE_WHEEL_STEP = 50; // trackpads coasting to a stop send less
  const SWIPE_DISTANCE = 50;

  const sections = [...document.querySelectorAll('main > section')];
  const links = [...document.querySelectorAll('nav a')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const jumpTime = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--jump'));
  let current = 0;
  let jumpEnds = 0;
  let glitchTimer;

  function show(index) {
    current = index;
    sections.forEach((section, i) => {
      section.classList.toggle('active', i === index);
      section.inert = i !== index;
    });
    links.forEach((link) => {
      if (link.hash === '#' + sections[index].id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }

  // Two colored copies of the panel, torn apart by the animation in style.css.
  function addGhosts(section) {
    const panel = section.querySelector('.panel');
    for (const name of ['ghost-a', 'ghost-b']) {
      const ghost = panel.cloneNode(true);
      ghost.classList.add('ghost', name);
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
      section.append(ghost);
      ghost.scrollTop = panel.scrollTop;
    }
  }

  function stopGlitch() {
    clearTimeout(glitchTimer);
    document.querySelectorAll('.ghost').forEach((ghost) => ghost.remove());
    sections.forEach((section) => section.classList.remove('leaving', 'entering'));
  }

  function change(index) {
    const from = sections[current];
    const to = sections[index];
    stopGlitch();
    show(index);
    to.querySelector('.panel').scrollTop = 0;
    if (from === to) return;
    window.dispatchEvent(new Event('sectionchange')); // background.js listens
    if (reducedMotion.matches) return;

    jumpEnds = performance.now() + jumpTime;
    addGhosts(from);
    addGhosts(to);
    from.classList.add('leaving');
    to.classList.add('entering');
    glitchTimer = setTimeout(stopGlitch, jumpTime);
  }

  function jumpTo(index) {
    if (index < 0 || index >= sections.length || index === current) return;
    if (performance.now() < jumpEnds) return;
    change(index);
    history.replaceState(null, '', '#' + sections[index].id);
  }

  // A panel taller than the screen scrolls to its end before we jump.
  function panelCanScroll(direction) {
    const panel = sections[current].querySelector('.panel');
    const hidden = panel.scrollHeight - panel.clientHeight;
    return direction > 0 ? panel.scrollTop < hidden - 1 : panel.scrollTop > 1;
  }

  // Mouse wheel and trackpad. A trackpad keeps sending ever smaller events
  // after a flick, and those must not trigger a second jump.
  let lastWheelTime = -Infinity;
  let lastWheelSize = 0;
  let scrollingPanel = false;

  window.addEventListener('wheel', (event) => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const direction = Math.sign(event.deltaY);
    if (!direction) return;

    const size = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 33 : 1);
    const paused = event.timeStamp - lastWheelTime > GESTURE_GAP;
    const pushedAgain = size >= MOUSE_WHEEL_STEP && size >= lastWheelSize;
    lastWheelTime = event.timeStamp;
    lastWheelSize = size;
    if (paused) scrollingPanel = false;

    if (performance.now() < jumpEnds) {
      event.preventDefault();
    } else if (panelCanScroll(direction)) {
      scrollingPanel = true;
    } else {
      event.preventDefault();
      if (paused || (pushedAgain && !scrollingPanel)) jumpTo(current + direction);
    }
  }, { passive: false });

  // Touch
  let swipe = null;

  window.addEventListener('touchstart', (event) => {
    const touch = event.touches[0];
    swipe = event.touches.length > 1 ? null : {
      x: touch.clientX,
      y: touch.clientY,
      canScrollDown: panelCanScroll(1),
      canScrollUp: panelCanScroll(-1),
    };
  }, { passive: true });

  window.addEventListener('touchmove', (event) => {
    if (!swipe) return;
    const moved = swipe.y - event.touches[0].clientY;
    const sideways = Math.abs(swipe.x - event.touches[0].clientX);
    if (moved > 0 ? swipe.canScrollDown : swipe.canScrollUp) return;
    if (event.cancelable) event.preventDefault();
    if (Math.abs(moved) > SWIPE_DISTANCE && Math.abs(moved) > sideways) {
      swipe = null;
      jumpTo(current + Math.sign(moved));
    }
  }, { passive: false });

  // Keyboard
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    let direction;
    if (event.key === 'ArrowDown' || event.key === 'PageDown') direction = 1;
    else if (event.key === 'ArrowUp' || event.key === 'PageUp') direction = -1;
    else if (event.key === ' ') direction = event.shiftKey ? -1 : 1;
    else if (event.key === 'Home') return jumpTo(0);
    else if (event.key === 'End') return jumpTo(sections.length - 1);
    else return;

    event.preventDefault();
    if (panelCanScroll(direction)) {
      const panel = sections[current].querySelector('.panel');
      const distance = event.key.startsWith('Arrow') ? 80 : panel.clientHeight * 0.8;
      panel.scrollBy({ top: direction * distance });
    } else {
      jumpTo(current + direction);
    }
  });

  // Menu links, the back button and links such as /#projects
  function sectionFromAddress() {
    const index = sections.findIndex((section) => '#' + section.id === location.hash);
    return Math.max(index, 0);
  }

  window.addEventListener('hashchange', () => {
    change(sectionFromAddress());
    sections[current].focus({ preventScroll: true });
  });
  show(sectionFromAddress());
})();
