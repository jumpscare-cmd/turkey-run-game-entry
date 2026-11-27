// The game's rules and state, with no drawing and no browser in it: the turkey's
// run, the farmer chasing it, fences, ovens, thrown knives, corn and feathers,
// spawning, collisions, score, lives, distance and the escape / caught endings.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (and play sounds) without the world knowing about screens.

import {
  CORN, FARMER, FEATHER, FENCE, FIELD, GOAL_X, KNIFE, LIVES, METRES_PER_PX,
  MIN_HAZARD_GAP, OVEN, SPAWN_AHEAD, TURKEY,
} from './config.js';

export const KIND_FENCE = 0;
export const KIND_OVEN = 1;
export const KIND_CORN = 2;
export const KIND_FEATHER = 3;
export const KIND_KNIFE = 4;

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_STUMBLE = 8;
export const EVENT_KNIFE_DODGE = 16;
export const EVENT_OVER = 32;

export const OUTCOME_PLAYING = 'playing';
export const OUTCOME_ESCAPED = 'escaped';
export const OUTCOME_CAUGHT = 'caught';

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const turkey = {
    x: 200, y: FIELD.groundY - TURKEY.height, width: TURKEY.width, height: TURKEY.height,
    vy: 0, speed: TURKEY.cruiseSpeed, grounded: true, invulnerable: 0, stumble: 0, burst: 0,
  };
  const farmer = { x: turkey.x - FARMER.startGap, width: FARMER.width, height: FARMER.height };
  const hazards = [];
  const pickups = [];
  const knives = [];
  const state = {
    turkey, farmer, hazards, pickups, knives,
    score: 0, lives: LIVES, feathers: 0, elapsed: 0,
    distanceMetres: 0, gapMetres: FARMER.startGap * METRES_PER_PX,
    outcome: OUTCOME_PLAYING, caughtReason: '', knifeTimer: KNIFE.firstThrowAt,
    knifeInterval: KNIFE.interval, nextSpawnX: 950, cameraX: 0, runPhase: 0,
  };

  function reset() {
    turkey.x = 200;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vy = 0;
    turkey.speed = TURKEY.cruiseSpeed;
    turkey.grounded = true;
    turkey.invulnerable = 0;
    turkey.stumble = 0;
    turkey.burst = 0;
    farmer.x = turkey.x - FARMER.startGap;
    hazards.length = 0;
    pickups.length = 0;
    knives.length = 0;
    state.score = 0;
    state.lives = LIVES;
    state.feathers = 0;
    state.elapsed = 0;
    state.distanceMetres = 0;
    state.gapMetres = FARMER.startGap * METRES_PER_PX;
    state.outcome = OUTCOME_PLAYING;
    state.caughtReason = '';
    state.knifeTimer = KNIFE.firstThrowAt;
    state.knifeInterval = KNIFE.interval;
    state.nextSpawnX = 950;
    state.cameraX = 0;
    state.runPhase = 0;
  }

  function addHazard(kind, x) {
    if (kind === KIND_FENCE) hazards.push({ kind, x, width: FENCE.width, height: FENCE.height, knocked: false });
    else hazards.push({ kind, x, width: OVEN.width, height: OVEN.height, knocked: false });
  }

  function addCorn(x, y) {
    pickups.push({ kind: KIND_CORN, x, y, width: CORN.size, height: CORN.size, taken: false, bob: random() * 6.28 });
  }

  function addFeather(x) {
    pickups.push({ kind: KIND_FEATHER, x, y: FIELD.groundY - 70, width: FEATHER.size, height: FEATHER.size, taken: false, bob: 0 });
  }

  /** Build the farmyard ahead of the turkey: hazards spaced out, corn between them. */
  function spawnAhead() {
    while (state.nextSpawnX < turkey.x + SPAWN_AHEAD && state.nextSpawnX < GOAL_X - 400) {
      const roll = random();
      const x = state.nextSpawnX;
      if (roll < 0.34) {
        addHazard(KIND_FENCE, x);
        if (random() < 0.6) { addCorn(x + 90, FIELD.groundY - 30); addCorn(x + 140, FIELD.groundY - 30); }
        state.nextSpawnX = x + MIN_HAZARD_GAP + random() * 320;
      } else if (roll < 0.58) {
        addHazard(KIND_OVEN, x);
        addCorn(x + OVEN.width + 70, FIELD.groundY - 30);
        state.nextSpawnX = x + MIN_HAZARD_GAP + 120 + random() * 300;
      } else if (roll < 0.82) {
        addCorn(x, FIELD.groundY - 30);
        addCorn(x + 55, FIELD.groundY - 30);
        addCorn(x + 110, FIELD.groundY - 30);
        if (random() < 0.4) addCorn(x + 55, FIELD.groundY - 105);
        state.nextSpawnX = x + 260 + random() * 220;
      } else if (roll < 0.92) {
        addFeather(x);
        addCorn(x + 90, FIELD.groundY - 30);
        state.nextSpawnX = x + 340 + random() * 260;
      } else {
        addHazard(KIND_FENCE, x);
        addHazard(KIND_OVEN, x + 420);
        state.nextSpawnX = x + 880 + random() * 260;
      }
    }
    // The forest gate waits at the end of the run.
    if (turkey.x + SPAWN_AHEAD > GOAL_X - 400 && state.nextSpawnX < GOAL_X) state.nextSpawnX = GOAL_X;
  }

  function farmerSpeed() {
    return Math.min(FARMER.maxSpeed, FARMER.baseSpeed + state.elapsed * FARMER.rampPerSecond);
  }

  function loseLife(events) {
    state.lives -= 1;
    turkey.invulnerable = TURKEY.invulnerable;
    turkey.stumble = TURKEY.stumbleSeconds;
    farmer.x += FARMER.stumbleGain;
    if (state.lives <= 0) {
      state.outcome = OUTCOME_CAUGHT;
      state.caughtReason = 'no-lives';
      return events | EVENT_HIT | EVENT_OVER;
    }
    return events | EVENT_HIT;
  }

  function stumble(events) {
    turkey.stumble = TURKEY.stumbleSeconds;
    farmer.x += FARMER.stumbleGain;
    return events | EVENT_STUMBLE;
  }

  /**
   * One fixed step. `control` is -1 to brake, 1 to sprint, 0 to cruise; `jump`
   * is true on the step a jump was pressed. With `harmless` set (the title
   * screen's backdrop) the turkey runs and the farmer chases, but nothing
   * hurts it and nothing scores.
   */
  function step(dt, control, jump, harmless) {
    let events = 0;
    if (state.outcome !== OUTCOME_PLAYING && !harmless) return events;
    state.elapsed += dt;
    state.runPhase += dt * turkey.speed * 0.02;

    // Turkey speed: sprint / cruise / brake, burst from a feather, stumble drag.
    let target = control > 0 ? TURKEY.sprintSpeed : control < 0 ? TURKEY.brakeSpeed : TURKEY.cruiseSpeed;
    if (turkey.burst > 0) { target = FEATHER.burstSpeed; turkey.burst = Math.max(0, turkey.burst - dt); }
    if (turkey.stumble > 0) { target *= 0.55; turkey.stumble = Math.max(0, turkey.stumble - dt); }
    const accel = TURKEY.accel * dt;
    turkey.speed += Math.max(-accel, Math.min(accel, target - turkey.speed));

    if (jump && turkey.grounded) {
      turkey.vy = -TURKEY.jumpVelocity;
      turkey.grounded = false;
    }
    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - TURKEY.height) {
      turkey.y = FIELD.groundY - TURKEY.height;
      turkey.vy = 0;
      turkey.grounded = true;
    }
    turkey.x += turkey.speed * dt;
    if (turkey.invulnerable > 0) turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

    // The farmer never stops: he speeds up as the run goes on.
    farmer.x += farmerSpeed() * dt;

    spawnAhead();

    // Thrown carving knives: the farmer hurls one at the turkey, chest-high.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0 && turkey.x < GOAL_X - 300) {
      knives.push({
        kind: KIND_KNIFE, x: farmer.x + farmer.width, y: FIELD.groundY - KNIFE.flyHeight,
        width: KNIFE.width, height: KNIFE.height, vx: turkey.speed + KNIFE.speedBoost,
        spin: 0, passed: false,
      });
      state.knifeTimer = state.knifeInterval;
      state.knifeInterval = Math.max(KNIFE.minInterval, state.knifeInterval * KNIFE.intervalScale);
    }
    for (const knife of knives) {
      knife.x += knife.vx * dt;
      knife.spin += dt * 14;
      if (!knife.passed && knife.x > turkey.x + turkey.width) {
        knife.passed = true;
        if (!harmless) { state.score += KNIFE.dodgePoints; events |= EVENT_KNIFE_DODGE; }
      }
    }
    // Knives that flew far ahead, or fell far behind, leave the world.
    for (let index = knives.length - 1; index >= 0; index -= 1) {
      if (knives[index].x > turkey.x + 900 || knives[index].x < farmer.x - 300) knives.splice(index, 1);
    }

    // Pickups.
    for (const pickup of pickups) {
      if (pickup.taken) continue;
      if (harmless) continue;
      const box = { x: pickup.x, y: pickup.y + Math.sin(state.elapsed * 3 + pickup.bob) * 4, width: pickup.width, height: pickup.height };
      if (!overlaps(box, turkey)) continue;
      pickup.taken = true;
      if (pickup.kind === KIND_CORN) { state.score += CORN.points; events |= EVENT_CORN; }
      else {
        state.feathers += 1;
        state.score += FEATHER.points;
        turkey.burst = FEATHER.burstSeconds;
        events |= EVENT_FEATHER;
      }
    }

    // Hazards: fences trip, ovens burn. A jump that clears the top is safe.
    for (const hazard of hazards) {
      if (hazard.knocked) continue;
      const top = FIELD.groundY - hazard.height;
      const box = { x: hazard.x, y: top, width: hazard.width, height: hazard.height };
      if (!overlaps(box, turkey)) continue;
      if (harmless) continue;
      if (hazard.kind === KIND_FENCE) {
        hazard.knocked = true;
        events = stumble(events);
      } else if (turkey.invulnerable === 0) {
        events = loseLife(events);
        if (state.outcome !== OUTCOME_PLAYING) return events;
      }
    }

    // Knives: a hit costs a life; a jump or a brake dodges one.
    for (const knife of knives) {
      if (knife.passed) continue;
      const box = { x: knife.x + 6, y: knife.y + 2, width: knife.width - 12, height: knife.height - 4 };
      if (!overlaps(box, turkey) || harmless || turkey.invulnerable > 0) continue;
      knife.passed = true;
      events = loseLife(events);
      if (state.outcome !== OUTCOME_PLAYING) return events;
    }

    // Distance and score tick up with every metre run.
    state.distanceMetres = Math.max(0, Math.floor((turkey.x - 200) * METRES_PER_PX));
    if (!harmless) state.score += turkey.speed * dt * METRES_PER_PX * 2;
    state.gapMetres = Math.max(0, (turkey.x - farmer.x) * METRES_PER_PX);

    // The camera follows smoothly, turkey a quarter of the way across the screen.
    const wantCam = Math.max(0, turkey.x - FIELD.width * 0.28);
    state.cameraX += (wantCam - state.cameraX) * Math.min(1, dt * 6);

    // Caught: the farmer reaches the turkey. Escaped: the forest gate.
    if (!harmless && farmer.x + farmer.width >= turkey.x + 8) {
      state.outcome = OUTCOME_CAUGHT;
      state.caughtReason = 'farmer';
      return events | EVENT_OVER;
    }
    if (!harmless && turkey.x >= GOAL_X) {
      state.outcome = OUTCOME_ESCAPED;
      state.score += 500;
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, farmerSpeed };
}
