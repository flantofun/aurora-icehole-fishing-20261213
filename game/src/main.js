// main.js — boot, loop, event-to-sound wiring for Aurora Icehole.
// Hold to cast and reel, tap to jig and strike, read the tension.

import {
  createNight, startNight, switchSpot, beginCharge, releaseCast,
  jigBait, retrieveBait, strikeHook, dismissCatch, buyGear,
  updateNight, restartNight, GEAR_SHOP,
} from './state.js';
import { drawGame, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import { sfx, setMuted } from './audio.js';
import { applyShotPose } from './screenshot-poses.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seedParam = Number(params.get('seed'));
const runSeed = Number.isFinite(seedParam) && seedParam > 0
  ? Math.floor(seedParam) : 20261213;

const run = createNight(runSeed);
const ui = { now: 0, particles: [], muted: false };
let reelHeld = false;
let pressAt = 0;
let reelClickT = 0;
let warnT = 0;

if (shot) {
  document.body.classList.add('shot');
  applyShotPose(run, shot);
  run.events.length = 0;
  ui.now = 2.4;
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 130;
    ui.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      r: 2 + Math.random() * 3.4, life: 0.9, color,
    });
  }
}

function handleEvents() {
  for (const event of run.events) {
    if (event.type === 'cast') { sfx.cast(); setTimeout(() => sfx.plip(), 260); }
    else if (event.type === 'jig') sfx.jig();
    else if (event.type === 'bite') sfx.bite();
    else if (event.type === 'hook') sfx.hook();
    else if (event.type === 'surge') sfx.surge();
    else if (event.type === 'snap') sfx.snap();
    else if (event.type === 'escape' || event.type === 'missed' || event.type === 'spook') sfx.escape();
    else if (event.type === 'storm') {
      sfx.dawn();
      burst(478, 120, '#40ffb0', 60);
      burst(478, 120, '#8affd8', 30);
    } else if (event.type === 'catch') {
      sfx.land();
      const legend = event.entry && event.entry.speciesId === 'moon';
      burst(628, 286, '#ffffff', legend ? 90 : 34);
      burst(628, 286, '#ffd98a', legend ? 60 : 16);
      if (event.entry && event.entry.newSpecies) burst(628, 200, '#40ffb0', 40);
    } else if (event.type === 'buy') { sfx.buy(); burst(478, 200, '#8ae8b0', 18); }
    else if (event.type === 'spot') sfx.spot();
    else if (event.type === 'dawn') sfx.dawn();
  }
  run.events.length = 0;
}

const input = attachInput(canvas, {
  onActionDown() {
    pressAt = performance.now();
    if (run.phase === 'title') { startNight(run); return; }
    if (run.shopOpen || run.paused) return;
    if (run.phase === 'idle') beginCharge(run);
    else if (run.phase === 'bite') { strikeHook(run); reelHeld = true; }
    else if (run.phase === 'reeling') reelHeld = true;
    else if (run.phase === 'caught') dismissCatch(run);
    // waiting: a tap jigs on release, so holding does nothing yet
  },
  onActionUp() {
    const heldMs = performance.now() - pressAt;
    if (run.phase === 'charging') releaseCast(run);
    else if (run.phase === 'waiting' && heldMs < 420 && !run.shopOpen) jigBait(run);
    else if (run.phase === 'waiting' && !run.shopOpen) strikeHook(run);
    reelHeld = false;
  },
  onConfirm() {
    if (run.phase === 'title') startNight(run);
    else if (run.phase === 'caught') dismissCatch(run);
  },
  onNumber(n) {
    if (run.shopOpen) {
      const item = GEAR_SHOP[n - 1];
      if (item) buyGear(run, item.id);
    } else if (n >= 1 && n <= 3) {
      switchSpot(run, n - 1);
    }
  },
  onShop() {
    if (run.phase !== 'title' && run.phase !== 'dawn' && run.phase !== 'reeling') {
      run.shopOpen = !run.shopOpen;
    }
  },
  onRecast() { retrieveBait(run); },
  onPause() { run.paused = !run.paused; },
  onMute() { ui.muted = !ui.muted; setMuted(ui.muted); },
  onRestart() {
    if (run.phase === 'dawn' || run.phase === 'idle') restartNight(run);
  },
  onEscape() { run.shopOpen = false; },
  onCanvasDown(x, y, pressAction) {
    if (run.phase === 'title') { startNight(run); return; }
    // Spot tabs along the top bar are clickable.
    if (y > 18 && y < 70 && x > 330 && x < 838 && !run.shopOpen) {
      switchSpot(run, Math.min(2, Math.floor((x - 330) / 168)));
      return;
    }
    if (x > 972 && y > 470 && y < 530) { run.shopOpen = !run.shopOpen; return; }
    pressAction();
  },
});

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!shot) {
    ui.now += dt;
    updateNight(run, dt, { reelHeld: reelHeld && input.isActionDown() });
    handleEvents();
    // Reel clicks and tension warnings while fighting.
    if (run.phase === 'reeling' && reelHeld) {
      reelClickT -= dt;
      if (reelClickT <= 0) { sfx.reelClick(); reelClickT = 0.11; }
    }
    if (run.phase === 'reeling' && run.hooked && run.hooked.tension > 0.82) {
      warnT -= dt;
      if (warnT <= 0) { sfx.tensionWarn(); warnT = 0.28; }
    }
    for (const p of ui.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt * 1.1;
    }
    ui.particles = ui.particles.filter((p) => p.life > 0);
  }
  drawGame(ctx, run, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook for the headless play session.
window.__icehole = { run, ui };
