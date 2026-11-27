// The game's rules and state, with no drawing and no browser in it: the turkey's
// run, the farmer closing in behind, falling knives, ovens, fences and hay bales
// to clear, corn and feathers to grab, three stages from farmyard to kitchen.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  BALE, CORN, FEATHER, FARMER, FENCE, FIELD, KNIFE, LIVES, OVEN,
  POOL_SIZE, PX_PER_METRE, SCROLL, STAGES, TURKEY, WIN_DISTANCE,
} from './config.js';

export const KIND_KNIFE = 0;
export const KIND_OVEN = 1;
export const KIND_FENCE = 2;
export const KIND_BALE = 3;
export const KIND_CORN = 4;
export const KIND_FEATHER = 5;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_SHIELD = 32;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: TURKEY.homeX,
    y: FIELD.groundY - TURKEY.height,
    vy: 0,
    onGround: true,
    sliding: false,
    invulnerable: 0,
    shield: false,
    width: TURKEY.width,
    height: TURKEY.height,
  };
  const farmer = { x: FARMER.startX, width: FARMER.width, height: FARMER.height };
  const things = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    things.push({ active: false, kind: KIND_KNIFE, x: 0, y: 0, width: 0, height: 0, speed: 0, spin: 0 });
  }
  const state = {
    turkey, farmer, things,
    score: 0, distance: 0, lives: LIVES, stage: 0,
    elapsed: 0, scroll: SCROLL.base,
    knifeTimer: 1, ovenTimer: 2, fenceTimer: 1.4, baleTimer: 2, cornTimer: 0.7, featherTimer: 6,
  };

  function reset() {
    turkey.x = TURKEY.homeX;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.onGround = true;
    turkey.sliding = false;
    turkey.invulnerable = 0;
    turkey.shield = false;
    turkey.width = TURKEY.width;
    turkey.height = TURKEY.height;
    farmer.x = FARMER.startX;
    for (const thing of things) thing.active = false;
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.elapsed = 0;
    state.scroll = SCROLL.base;
    state.knifeTimer = 1;
    state.ovenTimer = 2;
    state.fenceTimer = 1.4;
    state.baleTimer = 2;
    state.cornTimer = 0.7;
    state.featherTimer = 6;
  }

  function freeThing() {
    for (let index = 0; index < things.length; index += 1) {
      if (!things[index].active) return things[index];
    }
    return null;
  }

  function spawnKnife() {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = KIND_KNIFE;
    thing.width = KNIFE.width;
    thing.height = KNIFE.height;
    thing.x = 60 + random() * (FIELD.width - 120);
    thing.y = -thing.height;
    thing.speed = KNIFE.fall + KNIFE.fallPerStage * state.stage + random() * 60;
    thing.spin = (random() - 0.5) * 1.2;
  }

  function spawnGround(kind, width, height) {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = kind;
    thing.width = width;
    thing.height = height;
    thing.x = FIELD.width + 40;
    thing.y = FIELD.groundY - height;
    thing.speed = 0;
    thing.spin = 0;
  }

  function spawnCorn() {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = KIND_CORN;
    thing.width = CORN.size;
    thing.height = CORN.size;
    thing.x = FIELD.width + 40;
    // Corn rides low or at jump height, so the player chooses whether to leap for it.
    thing.y = random() < 0.5 ? FIELD.groundY - CORN.size - 8 : FIELD.groundY - 170;
    thing.speed = 0;
    thing.spin = 0;
  }

  function spawnFeather() {
    const thing = freeThing();
    if (thing === null) return;
    thing.active = true;
    thing.kind = KIND_FEATHER;
    thing.width = FEATHER.size;
    thing.height = FEATHER.size;
    thing.x = FIELD.width + 40;
    thing.y = FIELD.groundY - 150;
    thing.speed = 0;
    thing.spin = 0;
  }

  function knifeInterval() {
    return Math.max(KNIFE.minInterval, KNIFE.interval * (KNIFE.intervalScale ** state.stage));
  }

  function stageOf(distance) {
    for (let index = STAGES.length - 1; index >= 0; index -= 1) {
      if (distance >= STAGES[index].from) return index;
    }
    return 0;
  }

  /**
   * One fixed step. `move` is -1, 0 or 1, `jump` and `slide` are held keys.
   * With `harmless` set (the title screen's backdrop) things move but nothing
   * touches the turkey and nothing scores.
   */
  function step(dt, move, jump, slide, harmless) {
    let events = 0;
    state.elapsed += dt;
    state.stage = stageOf(state.distance);
    state.scroll = SCROLL.base * STAGES[state.stage].speed;

    const metres = (state.scroll * dt) / PX_PER_METRE;
    state.distance += metres;
    if (!harmless) state.score += metres;
    if (state.distance >= WIN_DISTANCE) {
      state.distance = WIN_DISTANCE;
      return events | EVENT_WIN;
    }

    // The turkey runs: sideways on keys, up on jump, low on slide.
    turkey.x = Math.min(700, Math.max(60, turkey.x + move * TURKEY.runSpeed * dt));
    if (jump && turkey.onGround) {
      turkey.vy = TURKEY.jumpVy;
      turkey.onGround = false;
    }
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      turkey.onGround = true;
    }
    const wantSlide = slide && turkey.onGround;
    turkey.sliding = wantSlide;
    turkey.height = wantSlide ? TURKEY.slideHeight : TURKEY.height;
    if (wantSlide) turkey.y = FIELD.groundY - turkey.height;
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // The farmer never stops: he gains on the turkey, faster in later stages.
    farmer.x += (FARMER.advance + state.stage * 4) * dt;
    if (!harmless && farmer.x + farmer.width >= turkey.x) return events | EVENT_OVER;

    // Spawning, paced by the stage.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      state.knifeTimer += knifeInterval();
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer += CORN.interval;
    }
    state.featherTimer -= dt;
    if (state.featherTimer <= 0) {
      spawnFeather();
      state.featherTimer += FEATHER.interval;
    }
    state.fenceTimer -= dt;
    if (state.fenceTimer <= 0) {
      spawnGround(KIND_FENCE, FENCE.width, FENCE.height);
      state.fenceTimer += FENCE.interval;
    }
    if (state.stage >= 1) {
      state.baleTimer -= dt;
      if (state.baleTimer <= 0) {
        spawnGround(KIND_BALE, BALE.width, BALE.height);
        state.baleTimer += BALE.interval;
      }
    }
    if (state.stage >= 2) {
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0) {
        spawnGround(KIND_OVEN, OVEN.width, OVEN.height);
        state.ovenTimer += OVEN.interval;
      }
    }

    for (let index = 0; index < things.length; index += 1) {
      const thing = things[index];
      if (!thing.active) continue;
      if (thing.kind === KIND_KNIFE) {
        thing.y += thing.speed * dt;
        thing.x -= state.scroll * dt * 0.3;
        thing.spin += dt * 2;
        if (thing.y > FIELD.groundY) {
          thing.active = false;
          if (!harmless) state.score += KNIFE.dodgePoints;
          continue;
        }
      } else {
        thing.x -= state.scroll * dt;
        if (thing.x + thing.width < 0) {
          thing.active = false;
          continue;
        }
      }
      if (harmless || !overlaps(thing, turkey)) continue;
      if (thing.kind === KIND_CORN) {
        thing.active = false;
        state.score += CORN.points;
        farmer.x = Math.max(FARMER.startX, farmer.x - FARMER.cornPushback);
        events |= EVENT_CORN;
      } else if (thing.kind === KIND_FEATHER) {
        thing.active = false;
        turkey.shield = true;
        events |= EVENT_FEATHER;
      } else if (turkey.invulnerable === 0) {
        thing.active = false;
        if (turkey.shield) {
          turkey.shield = false;
          turkey.invulnerable = TURKEY.invulnerable;
          events |= EVENT_SHIELD;
        } else {
          state.lives -= 1;
          turkey.invulnerable = TURKEY.invulnerable;
          farmer.x += FARMER.surge;
          turkey.x = Math.max(60, turkey.x - 30);
          events |= EVENT_HIT;
          if (state.lives === 0) {
            events |= EVENT_OVER;
            break;
          }
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
