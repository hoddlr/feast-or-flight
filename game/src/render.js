// Drawing only: the renderer paints the world the rules built, plus the HUD and
// the screens. It knows nothing about input or sound. Every sprite comes from the
// engine-generated art under game/assets/; the small things (corn, feather, fence,
// hay bale, hearts) are drawn as flat vector shapes in the same style.

import { FIELD, LIVES, PALETTE, STAGES, WIN_DISTANCE } from './config.js';
import { KIND_BALE, KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_KNIFE, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_WIN = 4;

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, message, x, y, size, colour, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineJoin = 'round';
  ctx.strokeText(message, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(message, x, y);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -4, -9, 0, -5);
  ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = PALETTE.red;
    ctx.fill();
  } else {
    ctx.strokeStyle = PALETTE.cream;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCorn(ctx, thing) {
  const cx = thing.x + thing.width / 2;
  const cy = thing.y + thing.height / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.5);
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d9a520';
  for (let row = -1; row <= 1; row += 1) {
    for (let col = -1; col <= 1; col += 1) {
      ctx.beginPath();
      ctx.arc(col * 5, row * 8, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = PALETTE.good;
  ctx.beginPath();
  ctx.moveTo(-8, 10);
  ctx.lineTo(-14, 20);
  ctx.lineTo(-2, 16);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, thing) {
  const cx = thing.x + thing.width / 2;
  const cy = thing.y + thing.height / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.6 + Math.sin(thing.spin || 0) * 0.15);
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#d9a520';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.lineTo(0, 20);
  ctx.stroke();
  ctx.restore();
}

function drawFence(ctx, thing) {
  ctx.fillStyle = '#8a5a2b';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  for (const y of [thing.y + 8, thing.y + thing.height - 14]) {
    roundRect(ctx, thing.x, y, thing.width, 10, 4);
    ctx.fill();
    ctx.stroke();
  }
  for (const x of [thing.x + 6, thing.x + thing.width / 2 - 5, thing.x + thing.width - 16]) {
    roundRect(ctx, x, thing.y, 10, thing.height, 4);
    ctx.fill();
    ctx.stroke();
  }
}

function drawBale(ctx, thing) {
  ctx.fillStyle = '#e8b64c';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, thing.x, thing.y, thing.width, thing.height, 12);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#c8932e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(thing.x + thing.width / 2, thing.y + thing.height / 2, 14, 0, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(thing.x + thing.width / 2, thing.y + thing.height / 2, 7, 0, Math.PI * 1.5);
  ctx.stroke();
}

export function createRenderer(canvas, images) {
  const ctx = canvas.getContext('2d');

  function drawBackground(stage) {
    const bg = STAGES[stage].bg === 'kitchen' ? images.kitchenBg : images.farmBg;
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, FIELD.width, FIELD.height);
    } else {
      ctx.fillStyle = PALETTE.backdrop;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // A firm stage floor so the runners always stand on the same ground.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundTop;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
  }

  function drawThing(thing) {
    if (thing.kind === KIND_KNIFE) {
      const img = images.knife;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.save();
        ctx.translate(thing.x + thing.width / 2, thing.y + thing.height / 2);
        ctx.rotate(-Math.PI / 4 + Math.sin(thing.spin) * 0.15);
        ctx.drawImage(img, -32, -34, 64, 68);
        ctx.restore();
      }
      return;
    }
    if (thing.kind === KIND_OVEN) {
      const img = images.oven;
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, thing.x - 20, FIELD.groundY - 135, 150, 135);
      }
      return;
    }
    if (thing.kind === KIND_FENCE) drawFence(ctx, thing);
    else if (thing.kind === KIND_BALE) drawBale(ctx, thing);
    else if (thing.kind === KIND_CORN) drawCorn(ctx, thing);
    else if (thing.kind === KIND_FEATHER) drawFeather(ctx, thing);
  }

  function drawTurkey(turkey, elapsed) {
    if (turkey.invulnerable > 0 && Math.floor(elapsed / 0.12) % 2 === 0) return;
    const img = images.turkey;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const tilt = turkey.onGround ? 0 : Math.max(-0.22, Math.min(0.22, turkey.vy * 0.00035));
    ctx.save();
    ctx.translate(turkey.x + turkey.width / 2, turkey.y + turkey.height / 2);
    ctx.rotate(tilt);
    if (turkey.sliding) ctx.scale(1.15, 0.75);
    ctx.drawImage(img, -65, -44, 130, 88);
    ctx.restore();
    if (turkey.shield) {
      ctx.save();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(turkey.x + turkey.width / 2, turkey.y + turkey.height / 2, 62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFarmer(farmer) {
    const img = images.farmer;
    if (!img || !img.complete || img.naturalWidth === 0) return;
    ctx.drawImage(img, farmer.x - 10, FIELD.groundY - 105, 132, 105);
  }

  function drawHud(state, best, muted) {
    const stage = STAGES[state.stage];
    ctx.save();
    ctx.fillStyle = 'rgba(58, 36, 21, 0.88)';
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 3;
    roundRect(ctx, 16, 14, 250, 64, 12);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, FIELD.width / 2 - 150, 14, 300, 64, 12);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, FIELD.width - 266, 14, 250, 64, 12);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    text(ctx, `SCORE ${Math.floor(state.score)}`, 36, 38, 24, PALETTE.cream, 'left');
    text(ctx, `BEST ${Math.floor(best)}`, 36, 62, 14, PALETTE.muted, 'left', 700);
    text(ctx, `${stage.name.toUpperCase()}  ·  ${Math.floor(state.distance)} m`, FIELD.width / 2, 38, 22, PALETTE.cream);
    text(ctx, `${WIN_DISTANCE} m to freedom`, FIELD.width / 2, 62, 14, PALETTE.muted, 'center', 700);
    for (let i = 0; i < LIVES; i += 1) {
      heart(ctx, FIELD.width - 226 - (LIVES - 3) * 34 + i * 34, 46, 26, i < state.lives);
    }
    if (muted) text(ctx, 'MUTED (M)', FIELD.width - 40, 62, 12, PALETTE.muted, 'right', 700);

    // The farmer's closing gap, as a bar: the redder it gets, the closer he is.
    const gap = Math.max(0, state.turkey.x - (state.farmer.x + state.farmer.width));
    const closeness = Math.max(0, Math.min(1, 1 - gap / 420));
    const barW = 300;
    const barX = 16;
    const barY = FIELD.height - 34;
    ctx.save();
    ctx.fillStyle = 'rgba(58, 36, 21, 0.88)';
    roundRect(ctx, barX - 8, barY - 8, barW + 16, 30, 10);
    ctx.fill();
    ctx.fillStyle = '#3a2415';
    roundRect(ctx, barX, barY, barW, 14, 7);
    ctx.fill();
    ctx.fillStyle = closeness > 0.7 ? PALETTE.danger : PALETTE.orange;
    if (closeness > 0) {
      roundRect(ctx, barX, barY, Math.max(14, barW * closeness), 14, 7);
      ctx.fill();
    }
    ctx.restore();
    text(ctx, 'FARMER', barX, barY - 16, 13, PALETTE.cream, 'left', 800);
    if (closeness > 0.7) {
      text(ctx, "HE'S RIGHT BEHIND YOU!", barX + barW + 16, barY + 7, 18, PALETTE.danger, 'left');
    }
  }

  function overlay(alpha) {
    ctx.fillStyle = `rgba(20, 10, 4, ${alpha})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function draw(state, screen, best, muted) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawBackground(state.stage);
    for (const thing of state.things) {
      if (thing.active) drawThing(thing);
    }
    drawFarmer(state.farmer);
    drawTurkey(state.turkey, state.elapsed);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best, muted);
    if (screen === SCREEN_TITLE) {
      overlay(0.45);
      text(ctx, 'FEAST OR FLIGHT', FIELD.width / 2, 218, 72, PALETTE.gold);
      text(ctx, "A turkey's escape from Thanksgiving dinner", FIELD.width / 2, 282, 26, PALETTE.cream, 'center', 700);
      text(ctx, 'Press SPACE or click to start', FIELD.width / 2, 360, 26, PALETTE.cream);
      text(ctx, '← → run   ·   SPACE jump   ·   ↓ slide   ·   P pause   ·   M sound', FIELD.width / 2, 408, 18, PALETTE.muted, 'center', 700);
      text(ctx, 'Outrun the farmer. Dodge the knives. Clear the ovens. Reach 1500 m and earn your pardon.', FIELD.width / 2, 448, 18, PALETTE.muted, 'center', 700);
      if (best > 0) text(ctx, `Best score: ${Math.floor(best)}`, FIELD.width / 2, 496, 20, PALETTE.gold, 'center', 700);
    } else if (screen === SCREEN_PAUSED) {
      overlay(0.5);
      text(ctx, 'PAUSED', FIELD.width / 2, 330, 56, PALETTE.cream);
      text(ctx, 'Press P to keep running', FIELD.width / 2, 392, 22, PALETTE.muted, 'center', 700);
    } else if (screen === SCREEN_OVER) {
      overlay(0.55);
      text(ctx, 'DINNER IS SERVED', FIELD.width / 2, 280, 60, PALETTE.danger);
      text(ctx, `The farmer caught you at ${Math.floor(state.distance)} m`, FIELD.width / 2, 344, 24, PALETTE.cream, 'center', 700);
      text(ctx, `Score ${Math.floor(state.score)}  ·  Best ${Math.floor(Math.max(best, state.score))}`, FIELD.width / 2, 392, 22, PALETTE.gold, 'center', 700);
      text(ctx, 'Press R or click to run again', FIELD.width / 2, 448, 22, PALETTE.cream, 'center', 700);
    } else if (screen === SCREEN_WIN) {
      overlay(0.45);
      text(ctx, 'PARDONED!', FIELD.width / 2, 280, 72, PALETTE.gold);
      text(ctx, 'You made it past the kitchen — 1500 m to freedom!', FIELD.width / 2, 348, 24, PALETTE.cream, 'center', 700);
      text(ctx, `Score ${Math.floor(state.score)}  ·  Best ${Math.floor(Math.max(best, state.score))}`, FIELD.width / 2, 396, 22, PALETTE.gold, 'center', 700);
      text(ctx, 'Press R or click to run again', FIELD.width / 2, 452, 22, PALETTE.cream, 'center', 700);
    }
  }

  return { draw };
}
