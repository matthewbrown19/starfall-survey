const SHORTCUTS = {
  Enter: 'confirm', KeyR: 'restart', Escape: 'escape', KeyP: 'pause',
  KeyM: 'chart', Tab: 'chart', KeyV: 'mute', KeyH: 'home'
};
const PILOT_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft',
  'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE']);

export function bindControls(canvas, act, unlock) {
  const held = new Set();
  const pointer = { x: 0, y: 0, active: false, down: false };
  let scanRequested = false;
  window.addEventListener('keydown', event => {
    if (!SHORTCUTS[event.code] && !PILOT_KEYS.has(event.code)) return;
    if (event.code === 'Enter' && document.activeElement?.matches('button')) return;
    event.preventDefault();
    unlock();
    held.add(event.code);
    if (!event.repeat && SHORTCUTS[event.code]) act(SHORTCUTS[event.code]);
    if (!event.repeat && event.code === 'ArrowUp') act('previousContact');
    if (!event.repeat && event.code === 'ArrowDown') act('nextContact');
    if (!event.repeat && event.code === 'Space') { act('space'); scanRequested = true; }
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  const reset = () => { held.clear(); pointer.down = pointer.active = scanRequested = false; };
  window.addEventListener('blur', reset);
  function track(event) {
    const r = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - r.left) / r.width;
    pointer.y = (event.clientY - r.top) / r.height;
    pointer.active = true;
  }
  canvas.addEventListener('pointermove', track);
  canvas.addEventListener('pointerleave', () => { pointer.active = pointer.down = false; });
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    unlock();
    track(event);
    pointer.down = true;
    act('point', pointer);
  });
  window.addEventListener('pointerup', () => { pointer.down = false; });
  document.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (button && !button.disabled) {
      unlock();
      act(button.dataset.action, button.dataset.id);
      if (event.detail) button.blur();
    }
  });
  return {
    reset,
    pulseTaken() { scanRequested = false; },
    flight(aimAt) {
      return {
        x: Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft')),
        y: Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp')),
        aim: pointer.active ? aimAt(pointer) : null, pointerBurn: pointer.down,
        scan: scanRequested || held.has('Space'), mine: held.has('KeyE'), brake: held.has('ShiftLeft') || held.has('ShiftRight')
      };
    }
  };
}
