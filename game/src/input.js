// Keyboard and pointer input, read once per frame and handed to the loop as
// a movement direction plus the actions that happened since the last read.
// Arrow keys / WASD move, Space / Up / W / click jumps, Down / S slides,
// P pauses, R restarts, Enter confirms, M mutes.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'jump',
  KeyW: 'jump',
  Space: 'jump',
  ArrowDown: 'slide',
  KeyS: 'slide',
  Enter: 'confirm',
  KeyP: 'pause',
  Escape: 'pause',
  KeyR: 'restart',
  KeyM: 'mute',
};

export function createInput(canvas) {
  const held = { left: false, right: false, jump: false, slide: false };
  let queued = 0;

  function press(action) {
    if (action === 'confirm') queued |= ACTION_CONFIRM;
    else if (action === 'pause') queued |= ACTION_PAUSE;
    else if (action === 'restart') queued |= ACTION_RESTART;
    else if (action === 'mute') queued |= ACTION_MUTE;
  }

  function onKeyDown(event) {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (action === 'jump' || action === 'slide' || action === 'left' || action === 'right') {
      held[action] = true;
    } else {
      press(action);
    }
    event.preventDefault();
  }

  function onKeyUp(event) {
    const action = KEYMAP[event.code];
    if (action === 'jump' || action === 'slide' || action === 'left' || action === 'right') {
      held[action] = false;
    }
  }

  // A click (or tap) jumps; the loop turns it into a confirm on menus.
  function onPointer(event) {
    event.preventDefault();
    press('confirm');
    held.jump = true;
    window.setTimeout(() => { held.jump = false; }, 120);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function direction() {
    if (held.left && !held.right) return -1;
    if (held.right && !held.left) return 1;
    return 0;
  }

  function jumping() {
    return held.jump;
  }

  function sliding() {
    return held.slide;
  }

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  return { direction, jumping, sliding, takeActions };
}
