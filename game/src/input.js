// Keyboard + mouse controls. Mouse position steers like a stick when held
// or toggled; keys always work. Returns smoothed -1..1 control axes.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false };
  const pressed = new Set();

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (mouse.down) mouse.active = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouse.down = true;
    mouse.active = true;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointerup', () => { mouse.down = false; });

  const has = (...names) => names.some((n) => keys.has(n));
  const axis = (neg, pos) => (has(...pos) ? 1 : 0) - (has(...neg) ? 1 : 0);
  const dead = (v) => (Math.abs(v) < 0.06 ? 0 : v);

  return {
    read() {
      let rollIn = axis(['a', 'arrowleft'], ['d', 'arrowright']);
      let pitchIn = axis(['s', 'arrowdown'], ['w', 'arrowup']);
      // Pull back (mouse down / S) climbs, like a real stick.
      if (mouse.active && rollIn === 0) rollIn = dead(mouse.x * 1.25);
      if (mouse.active && pitchIn === 0) pitchIn = dead(mouse.y * 1.15);
      return {
        rollIn: Math.max(-1, Math.min(1, rollIn)),
        pitchIn: Math.max(-1, Math.min(1, pitchIn)),
        throttleIn: axis(['shift'], [' ']) || axis(['q'], ['e']),
        rudderIn: axis(['z'], ['c']),
      };
    },
    wasPressed(key) {
      const hit = pressed.has(key);
      if (hit) pressed.delete(key);
      return hit;
    },
    clearPressed() { pressed.clear(); },
  };
}
