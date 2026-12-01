// Pulau Bertahan — everything on the canvas. The renderer only paints what
// the world holds, plus a fixed seeded decoration layer, so the same world
// always looks the same. All art is drawn in code; there are no images.

import { BUILD, FIELD, FONT, PALETTE, PLAYER } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Fixed decoration: flowers and pebbles scattered once, same every load. */
const decorRandom = createRandom(20261130);
const DECOR = [];
for (let i = 0; i < 46; i += 1) {
  DECOR.push({
    x: 130 + decorRandom() * 1020,
    y: 110 + decorRandom() * 500,
    kind: decorRandom() < 0.55 ? 'flower' : 'pebble',
    c: decorRandom() < 0.5 ? '#e8e36b' : '#f2f2f2',
    r: 2 + decorRandom() * 3,
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(4, (w - 4) * Math.min(1, frac)), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w + 8, y + h / 2);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const W = FIELD.width;
  const H = FIELD.height;

  function drawWater(t) {
    ctx.fillStyle = PALETTE.waterDeep;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.ellipse(640, 360, 612, 332, 0, 0, Math.PI * 2);
    ctx.fill();
    // Gentle wave arcs drifting with time.
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const yy = 90 + i * 130 + Math.sin(t * 0.7 + i * 1.7) * 8;
      ctx.beginPath();
      ctx.arc(150 + i * 220, yy, 34 + (i % 2) * 14, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }

  function drawIsland() {
    // Sand ring, then grass.
    ctx.fillStyle = PALETTE.sand;
    ctx.beginPath();
    ctx.ellipse(640, 360, 600, 320, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sandDark;
    ctx.beginPath();
    ctx.ellipse(640, 360, 566, 292, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.grass;
    ctx.beginPath();
    ctx.ellipse(640, 360, 520, 250, 0, 0, Math.PI * 2);
    ctx.fill();
    // Grass patches for texture.
    ctx.fillStyle = PALETTE.grassLight;
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      ctx.ellipse(240 + i * 105, 180 + ((i * 97) % 380), 46, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 7; i += 1) {
      ctx.beginPath();
      ctx.ellipse(300 + i * 130, 520 - ((i * 83) % 330), 40, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const d of DECOR) {
      if (d.kind === 'flower') {
        ctx.fillStyle = d.c;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(120,110,90,0.7)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawNode(n, t) {
    const sway = Math.sin(t * 2 + n.wobble) * 2;
    if (n.kind === 'tree') {
      ctx.fillStyle = PALETTE.treeTrunk;
      ctx.fillRect(n.x - 5, n.y - 6, 10, 22);
      ctx.fillStyle = PALETTE.treeTop;
      ctx.beginPath();
      ctx.arc(n.x + sway, n.y - 26, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.treeTopLight;
      ctx.beginPath();
      ctx.arc(n.x - 8 + sway, n.y - 34, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(n.x + 10 + sway, n.y - 32, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (n.kind === 'rock') {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.ellipse(n.x, n.y + 4, 24, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.ellipse(n.x - 3, n.y - 2, 19, 13, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(n.x - 8, n.y - 7, 7, 4, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.berryBush;
      ctx.beginPath();
      ctx.arc(n.x, n.y - 4, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(n.x - 10, n.y + 2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(n.x + 11, n.y + 3, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.berry;
      for (const [ox, oy] of [[-8, -8], [4, -12], [10, 2], [-2, 4]]) {
        ctx.beginPath();
        ctx.arc(n.x + ox, n.y + oy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Hits left as small pips under the node.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    for (let i = 0; i < n.maxHits; i += 1) {
      ctx.beginPath();
      ctx.arc(n.x - (n.maxHits - 1) * 5 + i * 10, n.y + 22, i < n.hitsLeft ? 3 : 2, 0, Math.PI * 2);
      ctx.fillStyle = i < n.hitsLeft ? '#fff' : 'rgba(255,255,255,0.25)';
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
    }
  }

  function drawBuilding(b, t) {
    if (b.kind === 'campfire') {
      ctx.fillStyle = PALETTE.rock;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(b.x + Math.cos(a) * 16, b.y + Math.sin(a) * 10, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(b.x - 10, b.y + 4);
      ctx.lineTo(b.x + 10, b.y - 2);
      ctx.moveTo(b.x + 10, b.y + 4);
      ctx.lineTo(b.x - 10, b.y - 2);
      ctx.stroke();
      const fl = 1 + Math.sin(t * 9 + b.x) * 0.18;
      ctx.fillStyle = PALETTE.fireOuter;
      ctx.beginPath();
      ctx.moveTo(b.x - 12, b.y);
      ctx.quadraticCurveTo(b.x - 4, b.y - 34 * fl, b.x, b.y - 26 * fl);
      ctx.quadraticCurveTo(b.x + 4, b.y - 34 * fl, b.x + 12, b.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireMid;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y);
      ctx.quadraticCurveTo(b.x - 2, b.y - 22 * fl, b.x, b.y - 18 * fl);
      ctx.quadraticCurveTo(b.x + 2, b.y - 22 * fl, b.x + 8, b.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 6, 5 * fl, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Shelter: log walls and a leaf roof.
      ctx.fillStyle = PALETTE.shelterWood;
      ctx.fillRect(b.x - 34, b.y - 6, 68, 26);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(b.x - 34, b.y - 6, 68, 5);
      ctx.fillStyle = PALETTE.shelterRoof;
      ctx.beginPath();
      ctx.moveTo(b.x - 42, b.y - 4);
      ctx.lineTo(b.x, b.y - 34);
      ctx.lineTo(b.x + 42, b.y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4c8a3d';
      ctx.beginPath();
      ctx.moveTo(b.x - 30, b.y - 10);
      ctx.lineTo(b.x, b.y - 30);
      ctx.lineTo(b.x + 30, b.y - 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3a2a1a';
      ctx.fillRect(b.x - 9, b.y + 4, 18, 16);
    }
  }

  function drawBoar(b, t) {
    const bob = Math.sin(t * 8 + b.wobble) * 2;
    ctx.fillStyle = PALETTE.boarDark;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 10 + bob, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.boar;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + bob, 21, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head and snout, facing the player side is drawn by the caller order.
    ctx.beginPath();
    ctx.arc(b.x + 20, b.y - 2 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98d7a';
    ctx.beginPath();
    ctx.arc(b.x + 28, b.y - 2 + bob, 5, 0, Math.PI * 2);
    ctx.fill();
    // Tusk and eye.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(b.x + 22, b.y + 2 + bob);
    ctx.lineTo(b.x + 28, b.y + 6 + bob);
    ctx.lineTo(b.x + 24, b.y + 2 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(b.x + 22, b.y - 5 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
    // Bristle + hp pips.
    ctx.strokeStyle = '#3a2a22';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x - 14, b.y - 10 + bob);
    ctx.lineTo(b.x - 8, b.y - 16 + bob);
    ctx.moveTo(b.x - 4, b.y - 12 + bob);
    ctx.lineTo(b.x + 2, b.y - 17 + bob);
    ctx.stroke();
    ctx.fillStyle = b.hp >= 3 ? '#7ee081' : b.hp === 2 ? '#f2c94c' : '#ff6b5e';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(b.x - 10 + i * 10, b.y - 24, i < b.hp ? 3 : 2, 0, Math.PI * 2);
      ctx.fillStyle = i < b.hp ? '#fff' : 'rgba(255,255,255,0.3)';
      ctx.fill();
    }
  }

  function drawPlayer(p, t) {
    const bob = p.moving ? Math.sin(t * 12) * 2 : Math.sin(t * 2) * 1;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body.
    ctx.fillStyle = PALETTE.player;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerDark;
    ctx.beginPath();
    ctx.arc(p.x, p.y + 6 + bob, PLAYER.radius - 4, 0, Math.PI);
    ctx.fill();
    // Face: eyes toward facing, headband.
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(p.x + p.facing * 6, p.y - 4 + bob, 2.5, 0, Math.PI * 2);
    ctx.arc(p.x + p.facing * 6, p.y + 4 + bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d43d5e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, PLAYER.radius - 3, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Gather progress ring.
    if (p.gatherNode && p.gatherProgress > 0) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(p.x, p.y + bob, PLAYER.radius + 8, -Math.PI / 2, -Math.PI / 2 + p.gatherProgress * Math.PI * 2);
      ctx.stroke();
    }
    // Click-to-move target marker.
    if (p.moveTarget) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.moveTarget.x, p.moveTarget.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawParticles(state) {
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      if (pt.kind === 'ember') ctx.fillStyle = '#ffcf4d';
      else if (pt.kind === 'hit') ctx.fillStyle = '#fff';
      else if (pt.kind === 'tree') ctx.fillStyle = '#3f9a3f';
      else if (pt.kind === 'rock') ctx.fillStyle = '#9a9aa2';
      else if (pt.kind === 'bush') ctx.fillStyle = '#d43d5e';
      else if (pt.kind === 'build') ctx.fillStyle = '#f2b544';
      else ctx.fillStyle = '#8be28b';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = `bold 15px ${FONT}`;
    ctx.textAlign = 'center';
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = '#fff';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawNight(state, t) {
    const dark = state.phase === 'night' ? 1 : 0;
    if (!dark && !state.storm) return;
    ctx.fillStyle = state.storm ? PALETTE.storm : PALETTE.night;
    ctx.fillRect(0, 0, W, H);
    // Warm light pools around campfires cut through the dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of state.buildings) {
      if (b.kind !== 'campfire') continue;
      const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, BUILD.campfire.lightRadius);
      g.addColorStop(0, 'rgba(255, 180, 80, 0.5)');
      g.addColorStop(1, 'rgba(255, 180, 80, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(b.x, b.y, BUILD.campfire.lightRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    if (state.storm) {
      ctx.strokeStyle = 'rgba(200, 210, 255, 0.35)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 40; i += 1) {
        const x = ((i * 173 + t * 420) % 1400) - 60;
        const y = ((i * 89 + t * 700) % 800) - 40;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + 18);
        ctx.stroke();
      }
    }
  }

  function drawHud(state, best) {
    const p = state.player;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 12, 12, 560, 86, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    const phaseIcon = state.phase === 'day' ? '☀' : '☾';
    const phaseLen = state.phase === 'day' ? 60 : 30;
    ctx.fillText(`Hari ${state.day}  ${phaseIcon} ${Math.ceil(phaseLen - state.phaseT)} dtk`, 26, 32);
    if (state.storm) {
      ctx.fillStyle = PALETTE.danger;
      ctx.fillText('BADAI', 250, 32);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`Skor ${state.score}`, 26, 58);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Terbaik ${best}`, 130, 58);
    bar(ctx, 26, 70, 150, 14, p.hp / 100, '#e5534b', '❤');
    bar(ctx, 210, 70, 150, 14, p.hunger / 100, '#f2a541', '🍖');

    // Inventory panel, top right.
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, W - 420, 12, 408, 106, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`🪵 ${state.inv.wood}   🪨 ${state.inv.stone}   🫐 ${state.inv.berries}   🍖 ${state.inv.meat}`, W - 404, 32);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.fillText('1 = Api unggun (5🪵+3🪨)   2 = Pondok (8🪵+4🪨)', W - 404, 56);
    ctx.fillText('E = Makan beri   •   Klik babi untuk memukul', W - 404, 78);
    ctx.fillText('Klik pohon/batu/semak untuk mengumpulkan.', W - 404, 100);

    if (state.messageT > 0 && state.message) {
      ctx.fillStyle = PALETTE.panel;
      const mw = ctx.measureText(state.message).width + 32;
      roundRect(ctx, (W - mw) / 2, 112, mw, 34, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(state.message, W / 2, 130);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(8, 16, 12, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('PULAU BERTAHAN', W / 2, 210);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Bertahanlah di pulau. Kumpulkan, bangun, dan lewati malam.', W / 2, 256);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('WASD / panah bergerak  •  Klik untuk berjalan & mengumpulkan', W / 2, 330);
    ctx.fillText('1 api unggun  •  2 pondok  •  E makan beri  •  Klik babi untuk memukul', W / 2, 362);
    ctx.fillText('Lapar menguras nyawa. Api mengusir babi. Pondok memulihkanmu.', W / 2, 394);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = '#f2c94c';
    ctx.fillText('Tekan Spasi atau klik untuk mulai', W / 2, 452);
    if (best > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `16px ${FONT}`;
      ctx.fillText(`Skor terbaik: ${best}`, W / 2, 492);
    }
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(8, 10, 16, 0.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText('TIDAK BERTAHAN', W / 2, 220);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Kamu bertahan ${state.daysSurvived} hari di pulau.`, W / 2, 272);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`Skor ${state.score}   •   Terbaik ${Math.max(best, state.score)}`, W / 2, 330);
    ctx.font = `18px ${FONT}`;
    ctx.fillText(`Terkumpul ${state.gathered} bahan  •  Dibangun ${state.built}  •  Babi diusir ${state.boarsDown}`, W / 2, 376);
    ctx.fillStyle = '#f2c94c';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText('Tekan Spasi untuk mencoba lagi', W / 2, 440);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8, 10, 16, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 48px ${FONT}`;
    ctx.fillText('JEDA', W / 2, 330);
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Tekan P untuk lanjut', W / 2, 380);
  }

  function draw(state, screen, best) {
    const t = state.time;
    canvas.width = W;
    canvas.height = H;
    drawWater(t);
    drawIsland();
    const sorted = [...state.nodes].sort((a, b) => a.y - b.y);
    for (const n of sorted) drawNode(n, t);
    for (const b of state.buildings) drawBuilding(b, t);
    for (const boar of state.boars) drawBoar(boar, t);
    drawPlayer(state.player, t);
    drawParticles(state);
    drawNight(state, t);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
