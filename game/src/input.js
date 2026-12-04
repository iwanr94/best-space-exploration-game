// input.js — keyboard and mouse, kept as plain held-key state plus a queue of
// single presses (scan, pause, restart) the game consumes once per frame.
export function createInput() {
  return {
    keys: { thrust: false, left: false, right: false, brake: false },
    pressed: [], // one-shot actions: 'scan', 'pause', 'launch', 'restart', 'mute'
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
  };
}

const KEYMAP = {
  ArrowUp: 'thrust',
  KeyW: 'thrust',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'brake',
  KeyS: 'brake',
};

const PRESSMAP = {
  KeyE: 'scan',
  Space: 'scan',
  KeyP: 'pause',
  Escape: 'pause',
  Enter: 'launch',
  KeyR: 'restart',
  KeyM: 'mute',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const held = KEYMAP[event.code];
    if (held) {
      input.keys[held] = true;
      event.preventDefault();
      return;
    }
    const action = PRESSMAP[event.code];
    if (action && !event.repeat) {
      input.pressed.push(action);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const held = KEYMAP[event.code];
    if (held) input.keys[held] = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.clicked = true;
    input.mouse.clickX = event.clientX - rect.left;
    input.mouse.clickY = event.clientY - rect.top;
  });
  window.addEventListener('blur', () => {
    input.keys.thrust = false;
    input.keys.left = false;
    input.keys.right = false;
    input.keys.brake = false;
  });
}

// Take and clear the one-shot presses queued since the last frame.
export function drainPressed(input) {
  const out = input.pressed;
  input.pressed = [];
  return out;
}

// Take and clear the last mouse click, if any.
export function drainClick(input) {
  if (!input.mouse.clicked) return null;
  input.mouse.clicked = false;
  return { x: input.mouse.clickX, y: input.mouse.clickY };
}
