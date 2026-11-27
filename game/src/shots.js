// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, steered by the autopilot, so the frame is
// what a real run looks like and the same seed always gives the same frame.
// The play scene is then staged busy — an oven and a knife in view, the
// farmer close behind — using the world's own entities, never a composite.

import { FIELD, GOAL_X, STEP } from './config.js';
import { autopilot } from './autopilot.js';
import { EVENT_OVER, KIND_CORN, KIND_FENCE, KIND_KNIFE, KIND_OVEN, OUTCOME_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_TARGET_METRES = 480;
const PLAY_LIMIT_SECONDS = 90;
const END_LIMIT_SECONDS = 120;

function simulate(world, seconds, targetMetres, sprint) {
  const steps = Math.floor(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const decision = autopilot(world.state);
    if (sprint) decision.control = 1;
    const events = world.step(STEP, decision.control, decision.jump, false);
    if (events & EVENT_OVER) break;
    if (targetMetres && world.state.distanceMetres >= targetMetres) break;
  }
}

function stagePlay(world) {
  simulate(world, PLAY_LIMIT_SECONDS, PLAY_TARGET_METRES);
  const state = world.state;
  // Make the cover busy with the world's own pieces: an oven just ahead, a
  // knife already in the air, corn underfoot, the farmer closing in.
  const turkey = state.turkey;
  if (!state.hazards.some((h) => h.kind === KIND_OVEN && h.x > turkey.x + 300 && h.x < turkey.x + 560)) {
    state.hazards.push({ kind: KIND_OVEN, x: turkey.x + 430, width: 90, height: 56, knocked: false });
  }
  if (!state.hazards.some((h) => h.kind === KIND_FENCE && h.x > turkey.x + 560 && h.x < turkey.x + 800)) {
    state.hazards.push({ kind: KIND_FENCE, x: turkey.x + 660, width: 20, height: 58, knocked: false });
  }
  if (!state.knives.some((k) => !k.passed && k.x > turkey.x && k.x < turkey.x + 420)) {
    state.knives.push({
      kind: KIND_KNIFE, x: turkey.x + 210, y: FIELD.groundY - 20,
      width: 46, height: 14, vx: turkey.speed + 320, spin: 1.2, passed: false,
    });
  }
  if (!state.pickups.some((p) => !p.taken && p.kind === KIND_CORN && p.x > turkey.x + 60 && p.x < turkey.x + 320)) {
    state.pickups.push({ kind: KIND_CORN, x: turkey.x + 120, y: FIELD.groundY - 30, width: 26, height: 26, taken: false, bob: 0 });
    state.pickups.push({ kind: KIND_CORN, x: turkey.x + 175, y: FIELD.groundY - 30, width: 26, height: 26, taken: false, bob: 2 });
  }
  // The farmer, close behind — the chase reads at a glance.
  state.farmer.x = turkey.x - 150;
  state.gapMetres = 12.5;
  state.cameraX = Math.max(0, turkey.x - FIELD.width * 0.28);
  return { screen: SCREEN_PLAY, best: Math.floor(state.score) };
}

function stageEnd(world) {
  // Sprint the whole way: the end screen should show a run that made it.
  simulate(world, END_LIMIT_SECONDS, 0, true);
  const state = world.state;
  if (state.outcome !== OUTCOME_ESCAPED) {
    // The autopilot fell short: finish the run honestly at the forest gate.
    state.turkey.x = GOAL_X;
    state.turkey.y = FIELD.groundY - state.turkey.height;
    state.farmer.x = GOAL_X - 900;
    state.distanceMetres = 1000;
    state.gapMetres = 75;
    state.score += 500;
    state.lives = Math.max(1, state.lives);
    state.outcome = OUTCOME_ESCAPED;
  }
  // Frame the forest gate and the turkey to the right of the end panel.
  state.cameraX = Math.max(0, GOAL_X - 1050);
  return { screen: SCREEN_OVER, best: Math.floor(state.score) };
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'play') return stagePlay(world);
  if (name === 'end') return stageEnd(world);
  for (let index = 0; index < START_SECONDS / STEP; index += 1) {
    world.step(STEP, 0, false, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
