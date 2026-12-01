// Pulau Bertahan — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps (several in a slow frame, none in a
// fast one), and the renderer paints what is there. The game moves between
// four screens: title, play, paused and game over.
//
// ?seed=N fixes the island. ?shot=start|gather|build|night|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot. ?bot=1&seed=N plays with
// the autopilot and reports into document.title and window.PB_DEBUG.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUILT, EVENT_GATHER, EVENT_HIT, EVENT_OVER } from './world.js';
import { ACTION_BUILD_FIRE, ACTION_BUILD_SHELTER, ACTION_CONFIRM, ACTION_EAT, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { runBot, stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const bot = params.get('bot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

// Spawn the island once so the title screen already shows trees, rocks
// and bushes; startGame / stageShot / runBot reset it again anyway.
world.reset();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

// Debug handle for headless play-tests: the live world, always current.
window.PB_DEBUG = { world, seed };

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runBotMode() {
  const result = runBot(world, seed, 240);
  document.title = 'bot-done';
  window.PB_DEBUG.result = result;
  const screen = world.state.mode === 'over' ? SCREEN_OVER : SCREEN_PLAY;
  renderer.draw(world.state, screen, result.score);
  window.__shotReady = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    world.reset();
    world.state.mode = 'play';
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Bermain. Kumpulkan kayu, batu dan beri — bangun sebelum malam.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    audio.over();
    announce(`Tidak bertahan. Skor ${world.state.score}. Terbaik ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY && screen !== SCREEN_PAUSED) return;
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Jeda.');
      } else {
        screen = SCREEN_PLAY;
        announce('Bermain.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_BUILD_FIRE) {
      if (world.tryBuild('campfire')) audio.build();
    }
    if (actions & ACTION_BUILD_SHELTER) {
      if (world.tryBuild('shelter')) audio.build();
    }
    if (actions & ACTION_EAT) {
      if (world.eatBerry()) audio.eat();
    }
    const click = input.takeClick();
    if (click && screen === SCREEN_PLAY) {
      const what = world.clickAt(click.x, click.y);
      if (what === 'hit') audio.hit();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { dx: 0, dy: 0 });
      return;
    }
    const events = world.step(STEP, input.direction());
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_HIT) {
      audio.hurt();
      announce('Babi menyerang! Nyawa berkurang.');
    } else if (events & EVENT_GATHER) {
      audio.chop();
    } else if (events & EVENT_BUILT) {
      audio.build();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the night pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Pulau Bertahan. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (bot) runBotMode();
else if (shot) runShot(shot);
else runGame();
