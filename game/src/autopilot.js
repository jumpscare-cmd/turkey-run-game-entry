// The screenshot autopilot: plays the real rules like a decent player — jump
// the fences and ovens, jump the knives, sprint when the farmer closes in —
// so the staged scenes are frames a real run actually produces.


export function autopilot(state) {
  const turkey = state.turkey;
  const ahead = [];
  for (const hazard of state.hazards) {
    if (hazard.knocked) continue;
    const distance = hazard.x - turkey.x;
    if (distance > -40 && distance < 420) ahead.push({ distance, kind: hazard.kind });
  }
  ahead.sort((a, b) => a.distance - b.distance);

  // A knife can arrive from behind — the farmer throws from far back, so a
  // knife behind the turkey is still closing in on it. Watch the nearest
  // unpassed knife on either side.
  let knife = null;
  for (const item of state.knives) {
    if (!item.passed && item.x > turkey.x - 280 && item.x < turkey.x + 420) {
      if (!knife || item.x < knife.x) knife = item;
    }
  }

  let jump = false;
  if (turkey.grounded) {
    // Jump so the fence or oven arrives near the jump's apex: the trigger
    // distance scales with speed, since a faster turkey covers more ground
    // while it is in the air.
    const jumpDistance = turkey.speed * 0.3 + 12;
    if (ahead.length && ahead[0].distance < jumpDistance) jump = true;
    // Knives: jump late, when the knife is almost on the turkey — jump too
    // early and the turkey lands right as the knife arrives.
    else if (knife && knife.x - turkey.x > -70 && knife.x - turkey.x < 70) jump = true;
  }

  // Sprint when the farmer is close or the road ahead is clear; ease off
  // (brake) when a knife is about to arrive and a jump is not the answer.
  let control = 0;
  if (knife && knife.x - turkey.x < 130 && !turkey.grounded) control = 0;
  else if (state.gapMetres < 16 || !ahead.length) control = 1;
  else if (ahead.length && ahead[0].distance < 260) control = 0;
  else control = 1;
  return { control, jump };
}
