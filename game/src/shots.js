// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a simple
// autopilot (jump the ground things, sidestep the falling knives, chase the corn,
// keep ahead of the farmer), so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { FIELD, STEP, WIN_DISTANCE } from './config.js';
import { EVENT_OVER, EVENT_WIN, KIND_BALE, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** The autopilot: jump, move, or hold, from what the turkey can see. */
function autopilot(state) {
  const t = state.turkey;
  let obstacle = null;
  for (const thing of state.things) {
    if (!thing.active) continue;
    if (thing.kind === KIND_KNIFE || thing.kind === KIND_CORN || thing.kind === KIND_FEATHER) continue;
    if (thing.x + thing.width > t.x - 10 && thing.x < t.x + 260) {
      if (!obstacle || thing.x < obstacle.x) obstacle = thing;
    }
  }
  let knife = null;
  for (const thing of state.things) {
    if (!thing.active || thing.kind !== KIND_KNIFE) continue;
    if (thing.y < t.y + t.height && thing.x < t.x + t.width + 20 && thing.x + thing.width > t.x - 20) {
      if (!knife || thing.y > knife.y) knife = thing;
    }
  }
  // A knife right overhead is a reason not to jump: leaping into it is worse
  // than waiting for it to pass, so the autopilot steps aside instead.
  let knifeOverhead = false;
  for (const thing of state.things) {
    if (!thing.active || thing.kind !== KIND_KNIFE) continue;
    const kc = thing.x + thing.width / 2;
    if (kc > t.x - 10 && kc < t.x + t.width + 10 && thing.y + thing.height > t.y - 250 && thing.y < t.y) {
      knifeOverhead = true;
      break;
    }
  }
  let corn = null;
  for (const thing of state.things) {
    if (!thing.active || (thing.kind !== KIND_CORN && thing.kind !== KIND_FEATHER)) continue;
    if (!corn || thing.x < corn.x) corn = thing;
  }
  let jump = false;
  if (obstacle && t.onGround && !knifeOverhead) {
    const gap = obstacle.x - (t.x + t.width);
    if (gap < 100 && gap > -20) jump = true;
  }
  let move = 0;
  const farmerGap = t.x - (state.farmer.x + state.farmer.width);
  // A ground thing close ahead outranks everything: run at it and over it.
  // Stepping left to dodge a knife while a fence closes in is how the turkey
  // lands on the fence, so the fence owns the feet until it is behind.
  const obstacleGap = obstacle ? obstacle.x - (t.x + t.width) : Infinity;
  if (obstacle && obstacleGap < 200) {
    move = 1;
  } else if (knife) {
    const kc = knife.x + knife.width / 2;
    const tc = t.x + t.width / 2;
    // Step aside from the knife, but never step into the farmer to do it.
    const away = kc > tc ? -1 : 1;
    move = away === -1 && farmerGap < 150 ? 1 : away;
  } else if (farmerGap < 350) {
    // The farmer is the first danger: buy distance before chasing corn.
    move = 1;
  } else if (corn) {
    const cc = corn.x + corn.width / 2;
    const tc = t.x + t.width / 2;
    if (cc > tc + 12) move = 1;
    else if (cc < tc - 12) move = -1;
  } else if (t.x > 500) {
    // Nothing pressing and room to spare: drift back toward the middle, where
    // there is space to dodge either way, instead of hugging the right edge.
    move = -1;
  }
  return { move, jump };
}

/** Run the world forward with the autopilot until `until` says stop. */
function simulate(world, until) {
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    const pilot = autopilot(world.state);
    const events = world.step(STEP, pilot.move, pilot.jump, false, false);
    if (events & EVENT_OVER) return 'over';
    if (events & EVENT_WIN) return 'win';
    if (until(world.state)) return 'reached';
  }
  return 'timeout';
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * best score to show. Any name besides play/kitchen/end is the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  // The turkey is always drawn in a screenshot, never caught mid-blink.
  const showTurkey = () => { world.state.turkey.invulnerable = 0; };
  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, false, false, true);
    showTurkey();
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    let caught = false;
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const pilot = autopilot(world.state);
      if (world.step(STEP, pilot.move, pilot.jump, false, false) & EVENT_OVER) { caught = true; break; }
    }
    const over = caught || world.state.lives === 0;
    showTurkey();
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'kitchen') {
    const outcome = simulate(world, (state) => state.distance >= 1000);
    const over = outcome === 'over';
    showTurkey();
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const outcome = simulate(world, (state) => state.distance >= WIN_DISTANCE);
  showTurkey();
  if (outcome === 'win') return { screen: SCREEN_WIN, best: world.state.score };
  return { screen: SCREEN_OVER, best: world.state.score };
}
