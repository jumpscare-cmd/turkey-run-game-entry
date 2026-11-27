// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred; the world scrolls
// sideways through it under a camera that follows the turkey. Flat shapes and
// canvas text: a sunset farmyard, a running turkey, the chasing farmer, ovens,
// fences, thrown knives, corn and feathers, plus the HUD and the panels.

import { FIELD, FONT, GOAL_X, LIVES, PALETTE } from './config.js';
import { KIND_CORN, KIND_FEATHER, KIND_FENCE, KIND_KNIFE, KIND_OVEN, OUTCOME_CAUGHT, OUTCOME_ESCAPED } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LIFE_SIZE = 22;
const LIFE_GAP = 8;

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline = 'alphabetic') {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function drawSky(cameraX, elapsed) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    circle(1050, 110, 52, PALETTE.sun);
    circle(1050, 110, 72, 'rgba(255, 217, 122, 0.25)');
    // Drifting clouds, parallax 0.2.
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 430 - cameraX * 0.2 + elapsed * 6) % 1500 + 1500) % 1500 - 110;
      const cy = 70 + hash(i) * 130;
      ellipse(cx, cy, 70, 22, PALETTE.cloud);
      ellipse(cx + 40, cy + 8, 50, 18, PALETTE.cloud);
    }
    // Distant hills, parallax 0.4, and the barn by the farmhouse door.
    context.fillStyle = PALETTE.hillFar;
    for (let i = -1; i < 6; i += 1) {
      const hx = i * 420 - (cameraX * 0.4 % 420);
      context.beginPath();
      context.arc(hx, FIELD.groundY, 260, Math.PI, 0);
      context.fill();
    }
    context.fillStyle = PALETTE.hillNear;
    for (let i = -1; i < 7; i += 1) {
      const hx = i * 340 - (cameraX * 0.6 % 340);
      context.beginPath();
      context.arc(hx, FIELD.groundY, 170, Math.PI, 0);
      context.fill();
    }
  }

  function drawBarnAndGate(cameraX) {
    // The farmhouse barn, left behind at the start of the run.
    const bx = 60 - cameraX;
    if (bx > -260 && bx < FIELD.width + 260) {
      rect(bx, 470, 190, 150, PALETTE.barn);
      context.fillStyle = PALETTE.barnRoof;
      context.beginPath();
      context.moveTo(bx - 14, 472);
      context.lineTo(bx + 95, 400);
      context.lineTo(bx + 204, 472);
      context.closePath();
      context.fill();
      rect(bx + 70, 540, 50, 80, PALETTE.barnRoof);
      text('FARM', bx + 95, 520, 22, PALETTE.text, 'center');
    }
    // The forest gate: the escape, at the end of the run.
    const gx = GOAL_X - cameraX;
    if (gx > -260 && gx < FIELD.width + 260) {
      context.fillStyle = '#2f5d33';
      context.beginPath();
      context.arc(gx - 40, 470, 90, Math.PI, 0);
      context.fill();
      context.beginPath();
      context.arc(gx + 110, 460, 100, Math.PI, 0);
      context.fill();
      rect(gx - 30, 470, 170, 150, '#3d7a44');
      rect(gx + 20, 500, 70, 120, '#1d3a22');
      text('FOREST', gx + 55, 492, 20, PALETTE.text, 'center');
      text('FREEDOM', gx + 55, 640, 22, PALETTE.good, 'center');
    }
  }

  function drawGround(cameraX) {
    rect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY, PALETTE.ground);
    rect(0, FIELD.groundY, FIELD.width, 10, PALETTE.grass);
    // Grass tufts and pebbles, placed by a hash of world x so they never jump.
    for (let x = Math.floor(cameraX / 46) * 46; x < cameraX + FIELD.width + 46; x += 46) {
      const sx = x - cameraX;
      const h = hash(x);
      if (h < 0.5) {
        context.strokeStyle = PALETTE.grassLight;
        context.lineWidth = 3;
        context.beginPath();
        context.moveTo(sx, FIELD.groundY + 12);
        context.lineTo(sx + 4, FIELD.groundY + 2);
        context.moveTo(sx + 10, FIELD.groundY + 12);
        context.lineTo(sx + 12, FIELD.groundY + 4);
        context.stroke();
      } else if (h < 0.7) {
        ellipse(sx + 20, FIELD.groundY + 34, 7, 4, PALETTE.dirt);
      }
    }
    // A dirt track the turkey runs along.
    rect(0, FIELD.groundY + 52, FIELD.width, 6, 'rgba(0,0,0,0.18)');
  }

  function drawCorn(pickup, elapsed) {
    const bob = Math.sin(elapsed * 3 + pickup.bob) * 4;
    const cx = pickup.x + pickup.width / 2;
    const cy = pickup.y + pickup.height / 2 + bob;
    ellipse(cx, cy, 11, 15, PALETTE.corn);
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath();
    context.moveTo(cx - 10, cy + 6);
    context.lineTo(cx - 18, cy + 18);
    context.lineTo(cx - 4, cy + 12);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(cx + 10, cy + 6);
    context.lineTo(cx + 18, cy + 18);
    context.lineTo(cx + 4, cy + 12);
    context.closePath();
    context.fill();
  }

  function drawFeather(pickup, elapsed) {
    const bob = Math.sin(elapsed * 3 + pickup.bob) * 6;
    const cx = pickup.x + pickup.width / 2;
    const cy = pickup.y + pickup.height / 2 + bob;
    context.save();
    context.translate(cx, cy);
    context.rotate(-0.5 + Math.sin(elapsed * 2) * 0.15);
    ellipse(0, 0, 8, 16, PALETTE.feather);
    context.strokeStyle = '#c9bfa8';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(0, -16);
    context.lineTo(0, 16);
    context.stroke();
    context.restore();
  }

  function drawFence(hazard) {
    const top = FIELD.groundY - hazard.height;
    context.save();
    context.translate(hazard.x + hazard.width / 2, FIELD.groundY);
    if (hazard.knocked) context.rotate(1.15);
    else context.rotate(0);
    context.translate(-hazard.width / 2, -FIELD.groundY);
    rect(hazard.x - 4, top - 6, 8, hazard.height + 6, PALETTE.fenceWood);
    rect(hazard.x + hazard.width - 4, top - 6, 8, hazard.height + 6, PALETTE.fenceWood);
    rect(hazard.x - 8, top + 8, hazard.width + 16, 9, PALETTE.fenceWood);
    rect(hazard.x - 8, top + 30, hazard.width + 16, 9, PALETTE.fenceWood);
    context.restore();
  }

  function drawOven(hazard, elapsed) {
    const top = FIELD.groundY - hazard.height;
    const w = hazard.width;
    const glow = 0.5 + Math.sin(elapsed * 6) * 0.2;
    context.fillStyle = `rgba(255, 123, 47, ${0.25 * glow})`;
    context.beginPath();
    context.arc(hazard.x + w / 2, top + 10, 62, 0, Math.PI * 2);
    context.fill();
    rect(hazard.x, top, w, hazard.height, PALETTE.ovenBody);
    rect(hazard.x + 8, top + 8, w - 16, 10, PALETTE.ovenGlow);
    rect(hazard.x + 14, top + 24, w - 28, 26, PALETTE.ovenDoor);
    // Fire licking inside the oven door.
    context.fillStyle = PALETTE.ovenFire;
    context.beginPath();
    context.moveTo(hazard.x + 18, top + 46);
    context.quadraticCurveTo(hazard.x + w * 0.35, top + 26 + Math.sin(elapsed * 9) * 4, hazard.x + w * 0.5, top + 46);
    context.quadraticCurveTo(hazard.x + w * 0.65, top + 28, hazard.x + w - 18, top + 46);
    context.closePath();
    context.fill();
    // Chimney and heat waves.
    rect(hazard.x + w - 28, top - 24, 20, 24, PALETTE.ovenBody);
    context.strokeStyle = 'rgba(255,255,255,0.55)';
    context.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const wx = hazard.x + 18 + i * 26;
      context.beginPath();
      context.moveTo(wx, top - 4);
      context.quadraticCurveTo(wx + 8, top - 18, wx, top - 32);
      context.stroke();
    }
    text('OVEN', hazard.x + w / 2, top - 32, 16, PALETTE.ovenGlow, 'center');
  }

  function drawKnife(knife) {
    context.save();
    context.translate(knife.x + knife.width / 2, knife.y + knife.height / 2);
    context.rotate(knife.spin);
    rect(-knife.width / 2 + 14, -5, knife.width - 14, 10, PALETTE.knifeBlade);
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(knife.width / 2, -5);
    context.lineTo(knife.width / 2 + 12, 0);
    context.lineTo(knife.width / 2, 5);
    context.closePath();
    context.fill();
    rect(-knife.width / 2, -5, 16, 10, PALETTE.knifeHandle);
    context.restore();
  }

  function drawTurkey(turkey, runPhase, burst) {
    const cx = turkey.x + turkey.width / 2;
    const feet = turkey.y + turkey.height;
    const blink = turkey.invulnerable > 0 && Math.floor(turkey.invulnerable * 10) % 2 === 0;
    if (blink) return;
    const legSwing = turkey.grounded ? Math.sin(runPhase * 6) * 10 : 6;
    // Legs.
    context.strokeStyle = PALETTE.beak;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx - 8, feet - 8);
    context.lineTo(cx - 8 + legSwing, feet + 2);
    context.moveTo(cx + 8, feet - 8);
    context.lineTo(cx + 8 - legSwing, feet + 2);
    context.stroke();
    // Tail fan, fanned behind.
    for (let i = 0; i < 4; i += 1) {
      context.fillStyle = PALETTE.tail[i];
      context.save();
      context.translate(cx - 18, feet - 22);
      context.rotate(-0.9 + i * 0.45);
      context.beginPath();
      context.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // Body and wing.
    ellipse(cx, feet - 20, 30, 22, PALETTE.turkeyBody);
    ellipse(cx - 4, feet - 18, 18, 12, PALETTE.turkeyDark);
    // Head, beak and wattle, facing right.
    circle(cx + 24, feet - 44, 11, PALETTE.head);
    context.fillStyle = PALETTE.beak;
    context.beginPath();
    context.moveTo(cx + 33, feet - 46);
    context.lineTo(cx + 46, feet - 42);
    context.lineTo(cx + 33, feet - 38);
    context.closePath();
    context.fill();
    ellipse(cx + 28, feet - 32, 4, 7, PALETTE.wattle);
    circle(cx + 28, feet - 47, 2, '#1c1c22');
    // Feather-burst trail.
    if (burst > 0) {
      context.fillStyle = 'rgba(245, 240, 230, 0.8)';
      for (let i = 0; i < 3; i += 1) ellipse(cx - 40 - i * 14, feet - 24 + ((i * 7) % 12), 5, 8, 'rgba(245, 240, 230, 0.7)');
    }
  }

  function drawFarmer(farmer, runPhase, elapsed) {
    const cx = farmer.x + farmer.width / 2;
    const feet = FIELD.groundY;
    const legSwing = Math.sin(runPhase * 6 + 1.2) * 12;
    // Legs and boots.
    context.strokeStyle = PALETTE.farmerOveralls;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(cx - 6, feet - 44);
    context.lineTo(cx - 6 + legSwing, feet);
    context.moveTo(cx + 8, feet - 44);
    context.lineTo(cx + 8 - legSwing, feet);
    context.stroke();
    // Overalls and shirt.
    rect(cx - 18, feet - 78, 36, 40, PALETTE.farmerOveralls);
    rect(cx - 20, feet - 92, 40, 18, PALETTE.farmerShirt);
    // Arms pumping; one arm raised, mid-throw, on a cycle.
    const throwing = Math.sin(elapsed * 2.4) > 0.55;
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(cx - 16, feet - 86);
    context.lineTo(cx - 30, feet - 62 + legSwing * 0.5);
    context.moveTo(cx + 16, feet - 86);
    if (throwing) context.lineTo(cx + 34, feet - 108);
    else context.lineTo(cx + 30, feet - 62 - legSwing * 0.5);
    context.stroke();
    // Head, beard and straw hat.
    circle(cx + 2, feet - 104, 13, PALETTE.farmerSkin);
    ellipse(cx + 2, feet - 94, 10, 5, '#e8e0d0');
    ellipse(cx + 2, feet - 118, 26, 6, PALETTE.farmerHat);
    rect(cx - 8, feet - 130, 20, 12, PALETTE.farmerHat);
    text('!', cx + 34, feet - 118, 26, PALETTE.danger, 'center');
  }

  function drawHud(state) {
    rect(0, 0, FIELD.width, 64, 'rgba(24, 14, 8, 0.82)');
    text(`SCORE ${Math.floor(state.score)}`, 24, 40, 28, PALETTE.text, 'left');
    const metres = Math.floor(state.distanceMetres);
    text(`${metres}m / 1000m`, FIELD.width / 2, 30, 24, PALETTE.text, 'center');
    // Progress bar to the forest.
    rect(FIELD.width / 2 - 170, 40, 340, 10, '#4a3220');
    rect(FIELD.width / 2 - 170, 40, 340 * Math.min(1, metres / 1000), 10, PALETTE.good);
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
    text('LIVES', firstLife - 14, 40, 22, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      const lx = firstLife + life * (LIFE_SIZE + LIFE_GAP);
      const ly = 22;
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(255,255,255,0.18)';
      context.beginPath();
      context.moveTo(lx + LIFE_SIZE / 2, ly + LIFE_SIZE * 0.85);
      context.bezierCurveTo(lx - 2, ly + 10, lx + 2, ly, lx + LIFE_SIZE / 2, ly + 6);
      context.bezierCurveTo(lx + LIFE_SIZE - 2, ly, lx + LIFE_SIZE + 2, ly + 10, lx + LIFE_SIZE / 2, ly + LIFE_SIZE * 0.85);
      context.fill();
    }
    // Farmer gap meter, under the HUD.
    const gap = Math.max(0, state.gapMetres);
    const gapText = state.outcome === OUTCOME_ESCAPED ? 'FARMER LEFT BEHIND!' : `FARMER ${Math.round(gap)}m BEHIND`;
    text(gapText, 24, 96, 20, gap < 12 ? PALETTE.danger : PALETTE.muted, 'left');
    rect(24, 104, 220, 9, 'rgba(0,0,0,0.45)');
    rect(24, 104, 220 * Math.min(1, gap / 30), 9, gap < 12 ? PALETTE.danger : PALETTE.good);
    if (state.feathers > 0) text(`FEATHERS ${state.feathers} — burst ready`, FIELD.width - 24, 96, 20, PALETTE.feather, 'right');
    if (state.turkey.burst > 0) text('BURST!', FIELD.width - 24, 124, 22, PALETTE.ovenGlow, 'right');
  }

  function drawPanel(title, lines, prompt, accent) {
    const width = 640;
    const height = 170 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    rect(x, y, width, height, PALETTE.panel);
    context.strokeStyle = accent || PALETTE.panelEdge;
    context.lineWidth = 4;
    context.strokeRect(x, y, width, height);
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * 36, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 23, PALETTE.corn, 'center');
  }

  function drawField(state) {
    const cameraX = state.cameraX;
    drawSky(cameraX, state.elapsed);
    drawBarnAndGate(cameraX);
    drawGround(cameraX);
    context.save();
    context.translate(-cameraX, 0);
    for (const pickup of state.pickups) {
      if (pickup.taken || pickup.x < cameraX - 80 || pickup.x > cameraX + FIELD.width + 80) continue;
      if (pickup.kind === KIND_CORN) drawCorn(pickup, state.elapsed);
      else if (pickup.kind === KIND_FEATHER) drawFeather(pickup, state.elapsed);
    }
    for (const hazard of state.hazards) {
      if (hazard.x < cameraX - 200 || hazard.x > cameraX + FIELD.width + 200) continue;
      if (hazard.kind === KIND_FENCE) drawFence(hazard);
      else if (hazard.kind === KIND_OVEN) drawOven(hazard, state.elapsed);
    }
    for (const knife of state.knives) drawKnife(knife);
    drawFarmer(state.farmer, state.runPhase, state.elapsed);
    drawTurkey(state.turkey, state.runPhase, state.turkey.burst);
    context.restore();
  }

  function draw(state, screen, best, bestDistance) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('TURKEY RUN', [
        'Thanksgiving is coming — and you are the dinner.',
        'Outrun the farmer, jump the fences, clear the ovens,',
        'dodge his carving knives. Reach the forest, 1000m away.',
        'Corn scores, feathers give a speed burst.',
        `Best score ${best}   Best run ${Math.floor(bestDistance)}m`,
      ], '← → speed  •  SPACE / click to jump  •  P to pause', PALETTE.panelEdge);
      text('ESCAPE THANKSGIVING', FIELD.width / 2, 116, 30, PALETTE.corn, 'center');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The farmer waits. The oven stays hot.'], 'Press P or click to keep running');
    } else if (screen === SCREEN_OVER) {
      if (state.outcome === OUTCOME_ESCAPED) {
        drawPanel('ESCAPED!', [
          `You reached the forest — Thanksgiving is cancelled!`,
          `Score ${Math.floor(state.score)}   Distance 1000m   Best ${best}`,
          `Corn and feathers carried you home.`,
        ], 'Press Space or click to run again', PALETTE.good);
      } else {
        const reason = state.caughtReason === 'farmer'
          ? 'The farmer caught you by the tail feathers.'
          : 'Out of lives — the oven and the knives did their work.';
        drawPanel('CAUGHT!', [
          reason,
          `Score ${Math.floor(state.score)}   Distance ${Math.floor(state.distanceMetres)}m   Best ${best}`,
          'Dinner is served… unless you run again.',
        ], 'Press Space or click to run again', PALETTE.danger);
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
