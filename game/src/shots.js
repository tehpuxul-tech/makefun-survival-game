// Pulau Bertahan — scripted scenes for the screenshots and the bot smoke
// test. The game reads ?shot=<name>&seed=<n> from the URL: instead of
// waiting for a player, it builds a fixed scene with the seeded RNG, runs
// the real rules forward a fixed number of steps, and leaves the frame ready
// for a screenshot. ?bot=1 runs a scripted player instead and reports the
// result into the page, so a headless run can prove the whole loop end to
// end. Every scene plays the same rules as a human game.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The bot's brain: what to do on this step. Returns {dx, dy} movement. */
function autopilot(world, careless) {
  const s = world.state;
  const p = s.player;
  if (p.hp < 35 && s.inv.berries > 0 && !careless) {
    world.eatBerry();
  }
  // A boar on top of us: hit it if in range, else run.
  let threat = null;
  let threatD = 130;
  for (const b of s.boars) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < threatD) { threatD = d; threat = b; }
  }
  if (threat) {
    if (threatD < 90) {
      world.clickAt(threat.x, threat.y);
      return { dx: 0, dy: 0 };
    }
    const dx = (p.x - threat.x) / threatD;
    const dy = (p.y - threat.y) / threatD;
    return { dx, dy };
  }
  if (!careless) {
    const hasFire = s.buildings.some((b) => b.kind === 'campfire');
    const hasShelter = s.buildings.some((b) => b.kind === 'shelter');
    if (!hasFire && s.inv.wood >= 5 && s.inv.stone >= 3) {
      world.tryBuild('campfire');
      return { dx: 0, dy: 0 };
    }
    if (!hasShelter && s.inv.wood >= 8 && s.inv.stone >= 4) {
      world.tryBuild('shelter');
      return { dx: 0, dy: 0 };
    }
  }
  // Already channelling a gather: stand still and let it finish.
  if (p.gatherNode) return { dx: 0, dy: 0 };
  // Walk to the nearest node and start gathering it.
  let best = null;
  let bestD = Infinity;
  for (const n of s.nodes) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  if (best) {
    world.clickAt(best.x, best.y);
    return { dx: 0, dy: 0 };
  }
  return { dx: 0, dy: 0 };
}

function runSteps(world, seconds, careless) {
  const n = Math.floor(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    if (world.state.mode !== 'play') break;
    const move = autopilot(world, careless);
    world.step(STEP, move);
  }
}

function runStepsBlind(world, seconds) {
  const n = Math.floor(seconds / STEP);
  for (let i = 0; i < n; i += 1) {
    if (world.state.mode !== 'play') break;
    world.step(STEP, { dx: 0, dy: 0 });
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Scenes: start, gather, build, night, end.
 */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  if (name === 'gather') {
    s.mode = 'play';
    runSteps(world, 26, false);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'build') {
    s.mode = 'play';
    s.inv.wood = 20;
    s.inv.stone = 10;
    s.inv.berries = 6;
    world.tryBuild('campfire');
    // Face the other way so the shelter lands beside the fire, not on it.
    s.player.facing = -1;
    world.tryBuild('shelter');
    runSteps(world, 8, false);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'night') {
    s.mode = 'play';
    s.inv.wood = 20;
    s.inv.stone = 10;
    s.inv.berries = 6;
    world.tryBuild('campfire');
    // Fast-forward the whole first day, gathering as we go.
    runSteps(world, 60, false);
    // A few seconds into the night, boars closing in.
    runSteps(world, 6, false);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'end') {
    s.mode = 'play';
    // A careless player: gathers, never eats, never builds — hunger and
    // the night finish them, as they would a hurried first-timer.
    runSteps(world, 320, true);
    return { screen: s.mode === 'over' ? SCREEN_OVER : SCREEN_PLAY, best: s.score };
  }
  // Default: the title screen over an idling island with a fire lit.
  s.inv.wood = 13;
  s.inv.stone = 7;
  s.buildings.push({ kind: 'campfire', x: 540, y: 500 });
  s.buildings.push({ kind: 'shelter', x: 760, y: 480 });
  runStepsBlind(world, 5);
  return { screen: SCREEN_TITLE, best: 0 };
}

/** Bot smoke test: play for real, then report the result. */
export function runBot(world, seed, maxSeconds) {
  world.reset();
  world.state.mode = 'play';
  const cap = maxSeconds || 240;
  const n = Math.floor(cap / STEP);
  let steps = 0;
  for (let i = 0; i < n; i += 1) {
    if (world.state.mode !== 'play') break;
    const move = autopilot(world, false);
    world.step(STEP, move);
    steps += 1;
  }
  const s = world.state;
  return {
    seed,
    steps,
    seconds: +(steps * STEP).toFixed(1),
    score: s.score,
    day: s.day,
    phase: s.phase,
    gathered: s.gathered,
    built: s.built,
    boarsDown: s.boarsDown,
    health: Math.round(s.player.hp),
    hunger: Math.round(s.player.hunger),
    inventory: { ...s.inv },
    mode: s.mode,
  };
}
