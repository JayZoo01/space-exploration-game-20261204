// STARFALL SURVEY — keyboard and mouse state.
// One clear job: turn raw DOM events into the questions the game asks
// ("is thrust held?", "where was clicked?"), nothing else.

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  pulse: ['Space'],
  pause: ['KeyP'],
  mute: ['KeyM'],
  restart: ['KeyR'],
  confirm: ['Enter'],
};

export function createInput(canvas) {
  const input = {
    held: new Set(),
    mouse: { x: 0, y: 0, down: false },
    clicked: null, // {x, y} of the last click, consumed by the game each frame
    pressed: new Set(), // keys pressed since the last frame, consumed each frame
  };

  function keyName(code) {
    for (const [name, codes] of Object.entries(KEYS)) {
      if (codes.includes(code)) return name;
    }
    if (code === 'Digit1') return 'one';
    if (code === 'Digit2') return 'two';
    if (code === 'Digit3') return 'three';
    return null;
  }

  window.addEventListener('keydown', (event) => {
    const name = keyName(event.code);
    if (name) {
      if (!event.repeat) input.pressed.add(name);
      input.held.add(name);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const name = keyName(event.code);
    if (name) input.held.delete(name);
  });
  window.addEventListener('blur', () => input.held.clear());

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGameCoords(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGameCoords(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
  canvas.addEventListener('click', (event) => {
    input.clicked = toGameCoords(event);
  });

  /** Thrust direction from held keys, as a unit vector (or null). */
  input.thrustDirection = function thrustDirection() {
    let x = 0;
    let y = 0;
    if (input.held.has('left')) x -= 1;
    if (input.held.has('right')) x += 1;
    if (input.held.has('up')) y -= 1;
    if (input.held.has('down')) y += 1;
    if (x === 0 && y === 0) return null;
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  };

  /** True once for a key pressed since the last frame. */
  input.wasPressed = function wasPressed(name) {
    return input.pressed.has(name);
  };

  /** Clear the per-frame edges: call once per frame after the game reads them. */
  input.endFrame = function endFrame() {
    input.pressed.clear();
    input.clicked = null;
  };

  return input;
}
