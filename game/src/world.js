// Pulau Bertahan — the island, its rules and its creatures. Everything the
// game simulates lives here: the player, the resource nodes, the buildings,
// the boars, the day/night cycle and the storm. The renderer only paints
// what this module holds, so the screenshot scenes and the bot play the
// exact same rules as a human player.

import {
  BOAR,
  BUILD,
  DAY_LENGTH,
  DAY_SCORE,
  FIELD,
  NIGHT_LENGTH,
  NODE,
  PLAYER,
  REGROW_PER_DAWN,
  SPAWN,
  STEP,
  VITALS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_DAY = 4;
export const EVENT_BUILT = 8;
export const EVENT_GATHER = 16;

/** The island is an ellipse; the beach is the ring between the two radii. */
const ISLAND = { cx: 640, cy: 360, rx: 600, ry: 320 };
const GRASS = { cx: 640, cy: 360, rx: 520, ry: 250 };

function insideEllipse(x, y, e) {
  const dx = (x - e.cx) / e.rx;
  const dy = (y - e.cy) / e.ry;
  return dx * dx + dy * dy <= 1;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const state = {
    time: 0,
    day: 1,
    phase: 'day',
    phaseT: 0,
    storm: false,
    mode: 'title',
    score: 0,
    gathered: 0,
    built: 0,
    boarsDown: 0,
    daysSurvived: 0,
    message: '',
    messageT: 0,
    player: {
      x: 640, y: 430, hp: VITALS.healthMax, hunger: VITALS.hungerMax,
      facing: 1, moving: false, gatherNode: null, gatherProgress: 0,
      hitCooldown: 0, moveTarget: null,
    },
    inv: { wood: 0, stone: 0, berries: 0, meat: 0 },
    nodes: [],
    buildings: [],
    boars: [],
    particles: [],
    floats: [],
  };

  function placeNode(kind, minGap) {
    for (let tries = 0; tries < 60; tries += 1) {
      const x = 140 + random() * (FIELD.width - 280);
      const y = 110 + random() * (FIELD.height - 220);
      if (!insideEllipse(x, y, GRASS)) continue;
      let clear = true;
      for (const n of state.nodes) {
        if (dist(x, y, n.x, n.y) < minGap) { clear = false; break; }
      }
      if (clear && dist(x, y, state.player.x, state.player.y) > 90) {
        const def = NODE[kind];
        state.nodes.push({
          kind, x, y, hitsLeft: def.hits, maxHits: def.hits,
          radius: def.radius, wobble: random() * Math.PI * 2,
        });
        return true;
      }
    }
    return false;
  }

  function spawnInitialNodes() {
    state.nodes = [];
    for (let i = 0; i < SPAWN.tree; i += 1) placeNode('tree', 80);
    for (let i = 0; i < SPAWN.rock; i += 1) placeNode('rock', 70);
    for (let i = 0; i < SPAWN.bush; i += 1) placeNode('bush', 70);
  }

  function burst(x, y, kind, n) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x, y,
        vx: (random() - 0.5) * 140,
        vy: -40 - random() * 90,
        life: 0.5 + random() * 0.4,
        maxLife: 0.9,
        kind,
      });
    }
  }

  function floatText(x, y, text) {
    state.floats.push({ x, y, text, life: 1.1 });
  }

  function say(message) {
    state.message = message;
    state.messageT = 3;
  }

  function nearestNode(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const n of state.nodes) {
      const d = dist(x, y, n.x, n.y);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function nearestBoar(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const b of state.boars) {
      const d = dist(x, y, b.x, b.y);
      if (d < bestD) { bestD = d; best = b; }
    }
    return best;
  }

  function nearCampfire(x, y, radius) {
    for (const b of state.buildings) {
      if (b.kind === 'campfire' && dist(x, y, b.x, b.y) < radius) return true;
    }
    return false;
  }

  function nearShelter(x, y, radius) {
    for (const b of state.buildings) {
      if (b.kind === 'shelter' && dist(x, y, b.x, b.y) < radius) return true;
    }
    return false;
  }

  function spawnBoars() {
    const count = Math.min(1 + state.day - 1, 4);
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const x = ISLAND.cx + Math.cos(angle) * (ISLAND.rx - 40);
      const y = ISLAND.cy + Math.sin(angle) * (ISLAND.ry - 40);
      state.boars.push({
        x: Math.max(60, Math.min(FIELD.width - 60, x)),
        y: Math.max(60, Math.min(FIELD.height - 60, y)),
        hp: BOAR.hp, attackCd: 0, stun: 0, wobble: random() * Math.PI * 2,
      });
    }
    say(count === 1 ? 'Babi hutan datang saat gelap!' : `${count} babi hutan datang saat gelap!`);
  }

  function startNight() {
    state.phase = 'night';
    state.phaseT = 0;
    state.storm = state.day >= 2 && random() < 0.35;
    if (state.storm) say('Badai datang! Cari api unggun.');
    spawnBoars();
  }

  function startDay() {
    state.phase = 'day';
    state.phaseT = 0;
    state.storm = false;
    state.day += 1;
    state.daysSurvived += 1;
    state.score += DAY_SCORE;
    floatText(state.player.x, state.player.y - 40, `Hari ${state.day}  +${DAY_SCORE}`);
    for (let i = 0; i < REGROW_PER_DAWN.tree; i += 1) placeNode('tree', 80);
    for (let i = 0; i < REGROW_PER_DAWN.rock; i += 1) placeNode('rock', 70);
    for (let i = 0; i < REGROW_PER_DAWN.bush; i += 1) placeNode('bush', 70);
    say(`Hari ${state.day} — tumbuhan tumbuh lagi.`);
  }

  function reset() {
    state.time = 0;
    state.day = 1;
    state.phase = 'day';
    state.phaseT = 0;
    state.storm = false;
    state.mode = 'title';
    state.score = 0;
    state.gathered = 0;
    state.built = 0;
    state.boarsDown = 0;
    state.daysSurvived = 0;
    state.message = '';
    state.messageT = 0;
    state.player.x = 640;
    state.player.y = 430;
    state.player.hp = VITALS.healthMax;
    state.player.hunger = VITALS.hungerMax;
    state.player.facing = 1;
    state.player.moving = false;
    state.player.gatherNode = null;
    state.player.gatherProgress = 0;
    state.player.hitCooldown = 0;
    state.player.moveTarget = null;
    state.inv.wood = 0;
    state.inv.stone = 0;
    state.inv.berries = 0;
    state.inv.meat = 0;
    state.buildings = [];
    state.boars = [];
    state.particles = [];
    state.floats = [];
    spawnInitialNodes();
  }

  /** Keyboard movement: dx/dy in -1..1, normalised by the caller. */
  function setMove(dx, dy) {
    const p = state.player;
    if (dx !== 0 || dy !== 0) {
      p.moveTarget = null;
      p.gatherNode = null;
      p.gatherProgress = 0;
      const len = Math.hypot(dx, dy) || 1;
      p.x += (dx / len) * PLAYER.speed * STEP;
      p.y += (dy / len) * PLAYER.speed * STEP;
      if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
      p.moving = true;
    } else {
      p.moving = false;
    }
    clampToIsland(p);
  }

  function clampToIsland(p) {
    // Keep the player on the island ellipse, with a small margin.
    if (!insideEllipse(p.x, p.y, ISLAND)) {
      const dx = (p.x - ISLAND.cx) / ISLAND.rx;
      const dy = (p.y - ISLAND.cy) / ISLAND.ry;
      const len = Math.hypot(dx, dy) || 1;
      p.x = ISLAND.cx + (dx / len) * (ISLAND.rx - 24);
      p.y = ISLAND.cy + (dy / len) * (ISLAND.ry - 24);
    }
    p.x = Math.max(24, Math.min(FIELD.width - 24, p.x));
    p.y = Math.max(24, Math.min(FIELD.height - 24, p.y));
  }

  /** A mouse click: gather a node, hit a boar, or walk to the spot. */
  function clickAt(x, y) {
    const p = state.player;
    const boar = nearestBoar(x, y, BOAR.radius + 24);
    if (boar && dist(p.x, p.y, boar.x, boar.y) < PLAYER.hitRange + BOAR.radius) {
      hitBoar(boar);
      return 'hit';
    }
    const node = nearestNode(x, y, 46);
    if (node) {
      p.gatherNode = node;
      p.gatherProgress = 0;
      p.moveTarget = { x: node.x, y: node.y };
      return 'gather';
    }
    p.gatherNode = null;
    p.gatherProgress = 0;
    p.moveTarget = { x, y };
    return 'walk';
  }

  function hitBoar(boar) {
    const p = state.player;
    if (p.hitCooldown > 0) return;
    p.hitCooldown = PLAYER.hitCooldown;
    boar.hp -= 1;
    boar.stun = 0.4;
    const dx = boar.x - p.x;
    const dy = boar.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    boar.x += (dx / len) * 26;
    boar.y += (dy / len) * 26;
    burst(boar.x, boar.y, 'hit', 6);
    if (boar.hp <= 0) {
      state.boars.splice(state.boars.indexOf(boar), 1);
      state.inv.meat += BOAR.meat;
      state.score += BOAR.score;
      state.boarsDown += 1;
      floatText(boar.x, boar.y - 24, `+${BOAR.score} babi kabur!`);
      say('Babi kabur! Dapat daging.');
    }
  }

  function tryBuild(kind) {
    const cost = BUILD[kind];
    const p = state.player;
    if (state.inv.wood < cost.wood || state.inv.stone < cost.stone) {
      say(`Butuh ${cost.wood} kayu + ${cost.stone} batu.`);
      return false;
    }
    state.inv.wood -= cost.wood;
    state.inv.stone -= cost.stone;
    const bx = p.x + p.facing * 44;
    const by = p.y + 30;
    state.buildings.push({ kind, x: bx, y: by });
    state.score += cost.score;
    state.built += 1;
    burst(bx, by, 'build', 10);
    floatText(bx, by - 30, `+${cost.score}`);
    say(kind === 'campfire' ? 'Api unggun menyala — babi takut mendekat.' : 'Pondok berdiri! Istirahat di sini memulihkan tenaga.');
    return true;
  }

  function eatBerry() {
    const p = state.player;
    if (state.inv.berries <= 0) { say('Tidak ada beri. Cari semak beri.'); return false; }
    if (p.hunger >= VITALS.hungerMax) { say('Kenyang sudah.'); return false; }
    state.inv.berries -= 1;
    p.hunger = Math.min(VITALS.hungerMax, p.hunger + VITALS.berryFood);
    burst(p.x, p.y - 10, 'eat', 5);
    return true;
  }

  /** One fixed simulation step. `keys` is {dx, dy} from input; returns events. */
  function step(dt, keys) {
    let events = EVENT_NONE;
    const p = state.player;
    if (state.mode !== 'play') {
      // The title screen idles: embers drift, nothing else moves.
      updateParticles(dt);
      return events;
    }
    state.time += dt;
    state.phaseT += dt;
    if (p.hitCooldown > 0) p.hitCooldown -= dt;
    if (state.messageT > 0) state.messageT -= dt;

    // Day / night rollover.
    const phaseLen = state.phase === 'day' ? DAY_LENGTH : NIGHT_LENGTH;
    if (state.phaseT >= phaseLen) {
      if (state.phase === 'day') {
        startNight();
      } else {
        startDay();
        events |= EVENT_DAY;
      }
    }

    // Movement: keyboard first, else walk to the clicked spot.
    if (keys && (keys.dx !== 0 || keys.dy !== 0)) {
      setMove(keys.dx, keys.dy);
    } else if (p.moveTarget) {
      const d = dist(p.x, p.y, p.moveTarget.x, p.moveTarget.y);
      if (d < 8) {
        p.moveTarget = null;
        p.moving = false;
      } else {
        const dx = (p.moveTarget.x - p.x) / d;
        const dy = (p.moveTarget.y - p.y) / d;
        p.x += dx * PLAYER.speed * dt;
        p.y += dy * PLAYER.speed * dt;
        if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
        p.moving = true;
        clampToIsland(p);
      }
    } else {
      p.moving = false;
    }

    // Gathering: stand close and channel.
    if (p.gatherNode) {
      const n = p.gatherNode;
      const d = dist(p.x, p.y, n.x, n.y);
      if (d > PLAYER.gatherRange) {
        p.moveTarget = { x: n.x, y: n.y };
      } else {
        p.moveTarget = null;
        p.gatherProgress += dt / PLAYER.gatherTime;
        if (random() < 0.3) burst(n.x, n.y - 10, n.kind, 1);
        if (p.gatherProgress >= 1) {
          const def = NODE[n.kind];
          state.inv[def.yield] += def.amount;
          state.gathered += def.amount;
          state.score += def.score;
          floatText(n.x, n.y - 30, `+${def.amount} ${def.yield === 'wood' ? 'kayu' : def.yield === 'stone' ? 'batu' : 'beri'}`);
          n.hitsLeft -= 1;
          events |= EVENT_GATHER;
          if (n.hitsLeft <= 0) {
            burst(n.x, n.y, n.kind, 8);
            state.nodes.splice(state.nodes.indexOf(n), 1);
            p.gatherNode = null;
          }
          p.gatherProgress = 0;
        }
      }
    }

    // Hunger and health.
    const drain = VITALS.hungerDrain + (state.storm ? VITALS.stormHungerDrain : 0)
      + (nearCampfire(p.x, p.y, BUILD.campfire.lightRadius) ? -0.15 : 0);
    p.hunger = Math.max(0, p.hunger - drain * dt);
    if (p.hunger <= 0) p.hp -= VITALS.starveDrain * dt;
    if (nearShelter(p.x, p.y, BUILD.shelter.healRadius)) {
      p.hp = Math.min(VITALS.healthMax, p.hp + VITALS.shelterHeal * dt);
    }
    if (p.hp <= 0) {
      p.hp = 0;
      state.mode = 'over';
      return events | EVENT_OVER;
    }

    // Boars: chase, keep out of campfire light, attack on contact.
    for (let i = state.boars.length - 1; i >= 0; i -= 1) {
      const b = state.boars[i];
      if (b.stun > 0) { b.stun -= dt; continue; }
      if (b.attackCd > 0) b.attackCd -= dt;
      const d = dist(b.x, b.y, p.x, p.y);
      const fireNear = nearCampfire(b.x, b.y, BOAR.fireKeepOut);
      if (d > PLAYER.radius + BOAR.radius + 4 && !fireNear) {
        const dx = (p.x - b.x) / d;
        const dy = (p.y - b.y) / d;
        b.x += dx * BOAR.speed * dt;
        b.y += dy * BOAR.speed * dt;
      } else if (fireNear) {
        // Skirt the firelight instead of charging through it.
        const fx = state.buildings.find((bb) => bb.kind === 'campfire');
        if (fx) {
          const dx = (b.x - fx.x) / (dist(b.x, b.y, fx.x, fx.y) || 1);
          const dy = (b.y - fx.y) / (dist(b.x, b.y, fx.x, fx.y) || 1);
          b.x += dx * BOAR.speed * 0.6 * dt;
          b.y += dy * BOAR.speed * 0.6 * dt;
        }
      }
      if (d <= PLAYER.radius + BOAR.radius + 6 && b.attackCd <= 0) {
        b.attackCd = BOAR.attackCooldown;
        p.hp -= BOAR.damage;
        burst(p.x, p.y, 'hit', 8);
        events |= EVENT_HIT;
        if (p.hp <= 0) {
          p.hp = 0;
          state.mode = 'over';
          return events | EVENT_OVER;
        }
      }
    }

    // Campfire embers drift up.
    for (const b of state.buildings) {
      if (b.kind === 'campfire' && random() < 0.25) {
        state.particles.push({
          x: b.x + (random() - 0.5) * 14, y: b.y - 8,
          vx: (random() - 0.5) * 10, vy: -30 - random() * 30,
          life: 0.8, maxLife: 0.8, kind: 'ember',
        });
      }
    }

    updateParticles(dt);
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      state.floats[i].life -= dt;
      state.floats[i].y -= 22 * dt;
      if (state.floats[i].life <= 0) state.floats.splice(i, 1);
    }
    return events;
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 60 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  return {
    state,
    reset,
    step,
    setMove,
    clickAt,
    tryBuild,
    eatBerry,
    spawnBoars,
    ISLAND,
    GRASS,
    insideEllipse,
  };
}
