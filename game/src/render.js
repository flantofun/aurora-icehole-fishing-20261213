// render.js — painting the frozen lake: aurora sky (erupting in the
// Aurora Storm), ice cross-section, the underwater world, seven readable
// fish silhouettes, combo/storm HUD, species album, catch log, gear shop
// and the legendary-catch celebration. Water is never hidden by the UI.

import { SPECIES, speciesById } from './species.js';
import { SPOTS, clockLabel } from './lake.js';
import { GEAR_SHOP, currentSpot, currentPhase, gradeNight, statsOf,
  stormAt, comboMultiplier, albumCount } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 800;
const PANEL_X = 972;
const ICE_Y = 302;
const WATER_TOP = 338;
const HOLE_X = 478;

const SKIES = {
  dusk: ['#2c3a63', '#7a5a7e', '#e88a52'],
  deep: ['#060d24', '#12264a', '#1d3a5e'],
  aurora: ['#04101f', '#0b2a3a', '#14503f'],
  predawn: ['#27355e', '#6a5f8a', '#e8a06a'],
};

const stars = [];
{
  let s = 987654321;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 170; i++) stars.push({ x: rnd() * PANEL_X, y: rnd() * 250, r: 0.6 + rnd() * 1.6, tw: rnd() * 6.28 });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = '600') {
  ctx.font = weight + ' ' + size + 'px Georgia, serif';
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function baitPoint(run) {
  const spot = currentSpot(run);
  const floor = WATER_TOP + spot.floorY * (VIEW_H - WATER_TOP - 26);
  const depth01 = run.bait ? run.bait.depth01 : 0.5;
  return { x: HOLE_X + 26, y: WATER_TOP + 42 + depth01 * (floor - WATER_TOP - 70), floor };
}

export function hookedPoint(run, now) {
  const spot = currentSpot(run);
  const floor = WATER_TOP + spot.floorY * (VIEW_H - WATER_TOP - 26);
  const h = run.hooked;
  const sway = Math.sin(now * (h && h.surge > 0 ? 9 : 2.2)) * (h && h.surge > 0 ? 26 : 12);
  return {
    x: HOLE_X + 30 + sway + (h ? h.distance * 90 : 0),
    y: WATER_TOP + 26 + (h ? h.distance : 0.6) * (floor - WATER_TOP - 80),
    floor,
  };
}

function drawSky(ctx, run, now) {
  const phase = currentPhase(run);
  const cols = SKIES[phase.id];
  const g = ctx.createLinearGradient(0, 0, 0, ICE_Y);
  g.addColorStop(0, cols[0]); g.addColorStop(0.62, cols[1]); g.addColorStop(1, cols[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PANEL_X, ICE_Y + 4);

  const starAlpha = phase.id === 'dusk' ? 0.35 : 0.95;
  for (const st of stars) {
    ctx.globalAlpha = starAlpha * (0.55 + 0.45 * Math.sin(now * 2 + st.tw));
    ctx.fillStyle = '#eaf2ff';
    ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Moon with halo, low over the treeline at aurora peak.
  const moonX = 806, moonY = phase.id === 'dusk' ? 150 : 92;
  const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 92);
  halo.addColorStop(0, 'rgba(240,246,255,0.5)');
  halo.addColorStop(1, 'rgba(240,246,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 96, moonY - 96, 192, 192);
  ctx.fillStyle = '#f2f5e8';
  ctx.beginPath(); ctx.arc(moonX, moonY, 27, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(190,198,180,0.55)';
  for (const [cx, cy, cr] of [[-8, -4, 6], [9, 8, 4.5], [4, -13, 3.5]]) {
    ctx.beginPath(); ctx.arc(moonX + cx, moonY + cy, cr, 0, 6.29); ctx.fill();
  }

  const storm = stormAt(run.minute);
  drawAurora(ctx, storm ? 1.45 : phase.aurora, now);
  if (storm) {
    // Wind-driven snow streaks: the storm reads even in a still frame.
    ctx.strokeStyle = 'rgba(220,255,240,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 46; i++) {
      const x = ((i * 211 + now * 260) % (PANEL_X + 120)) - 60;
      const y = (i * 67 + now * 90) % 290;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34, y + 9); ctx.stroke();
    }
  }

  // Far shore: mountain ridge and pine silhouettes.
  ctx.fillStyle = 'rgba(16,30,52,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, ICE_Y);
  const ridge = [[0, 252], [120, 208], [240, 244], [370, 196], [500, 240], [640, 204], [770, 246], [890, 214], [972, 250], [972, ICE_Y]];
  for (const [x, y] of ridge) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,24,34,0.95)';
  for (let i = 0; i < 26; i++) {
    const x = 12 + i * 38 + ((i * 53) % 17);
    const h = 34 + ((i * 37) % 30);
    pineSilhouette(ctx, x, ICE_Y + 2, h);
  }
}

function pineSilhouette(ctx, x, baseY, h) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x + h * 0.26, baseY - h * 0.45);
  ctx.lineTo(x + h * 0.13, baseY - h * 0.45);
  ctx.lineTo(x + h * 0.3, baseY);
  ctx.lineTo(x - h * 0.3, baseY);
  ctx.lineTo(x - h * 0.13, baseY - h * 0.45);
  ctx.lineTo(x - h * 0.26, baseY - h * 0.45);
  ctx.closePath(); ctx.fill();
}

function drawAurora(ctx, intensity, now) {
  if (intensity <= 0.03) return;
  const bands = [
    { y: 66, amp: 28, col: '64,255,170', a: 0.78 },
    { y: 108, amp: 36, col: '64,220,255', a: 0.52 },
    { y: 148, amp: 24, col: '170,110,255', a: 0.34 },
  ];
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    ctx.beginPath();
    for (let x = -20; x <= PANEL_X + 20; x += 16) {
      const y = band.y + Math.sin(x * 0.006 + now * 0.35 + b * 1.7) * band.amp
        + Math.sin(x * 0.017 - now * 0.22) * 8;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    for (let x = PANEL_X + 20; x >= -20; x -= 16) {
      const y = band.y + 52 + b * 16 + Math.sin(x * 0.006 + now * 0.35 + b * 1.7) * band.amp;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, band.y - 30, 0, band.y + 90);
    g.addColorStop(0, 'rgba(' + band.col + ',' + (band.a * intensity) + ')');
    g.addColorStop(1, 'rgba(' + band.col + ',0)');
    ctx.fillStyle = g;
    ctx.fill();
  }
  // Vertical rays shimmering inside the main curtain.
  ctx.lineWidth = 3;
  for (let i = 0; i < 42; i++) {
    const x = 30 + i * 23;
    const top = 52 + Math.sin(x * 0.006 + now * 0.35) * 26;
    const len = 46 + 30 * Math.sin(now * 0.8 + i * 1.3);
    ctx.strokeStyle = 'rgba(120,255,200,' + (0.17 * intensity) + ')';
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 6, top + len); ctx.stroke();
  }
}

function drawIceAndWater(ctx, run, now) {
  const spot = currentSpot(run);
  // Water body: dark teal deepening downward, aurora tint at the top.
  const wg = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW_H);
  wg.addColorStop(0, '#17506b');
  wg.addColorStop(0.35, '#0d3a55');
  wg.addColorStop(1, '#051c30');
  ctx.fillStyle = wg;
  ctx.fillRect(0, ICE_Y, PANEL_X, VIEW_H - ICE_Y);

  // Light shaft through the hole.
  const shaft = ctx.createLinearGradient(0, WATER_TOP, 0, VIEW_H);
  shaft.addColorStop(0, 'rgba(190,240,255,0.30)');
  shaft.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(HOLE_X - 34, WATER_TOP);
  ctx.lineTo(HOLE_X + 40, WATER_TOP);
  ctx.lineTo(HOLE_X + 150, VIEW_H);
  ctx.lineTo(HOLE_X - 120, VIEW_H);
  ctx.closePath(); ctx.fill();

  drawLakeFloor(ctx, run, now);

  // Ice slab cross-section with bubbles and cracks.
  const ig = ctx.createLinearGradient(0, ICE_Y, 0, WATER_TOP);
  ig.addColorStop(0, '#eaf6ff');
  ig.addColorStop(0.5, '#b9dcf2');
  ig.addColorStop(1, '#7fb6d9');
  ctx.fillStyle = ig;
  ctx.fillRect(0, ICE_Y, PANEL_X, WATER_TOP - ICE_Y);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, ICE_Y - 5, PANEL_X, 9);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const x = (i * 173) % PANEL_X;
    ctx.beginPath();
    ctx.moveTo(x, ICE_Y + 8);
    ctx.lineTo(x + 34, ICE_Y + 20);
    ctx.lineTo(x + 58, ICE_Y + 14);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 211) % PANEL_X;
    const y = ICE_Y + 8 + ((i * 67) % 24);
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 6.29); ctx.fill();
  }
  if (spot.scenery === 'crack') {
    ctx.strokeStyle = 'rgba(90,240,255,0.9)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#5ae8ff'; ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(120, ICE_Y + 16); ctx.lineTo(300, ICE_Y + 8);
    ctx.lineTo(HOLE_X - 40, ICE_Y + 18); ctx.lineTo(700, ICE_Y + 6);
    ctx.lineTo(920, ICE_Y + 20);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // The hole itself: dark water disc with a snowy rim.
  ctx.fillStyle = '#0a2e44';
  ctx.beginPath(); ctx.ellipse(HOLE_X, ICE_Y + 3, 46, 11, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(HOLE_X, ICE_Y + 2, 48, 12, 0, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,220,255,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(HOLE_X, ICE_Y + 3, 34, 8, 0, 0, 6.29); ctx.stroke();

  // Falling snow.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 70; i++) {
    const x = ((i * 137 + now * 22 * (1 + (i % 3) * 0.4)) % (PANEL_X + 20)) - 10;
    const y = ((i * 89 + now * 34 * (1 + (i % 4) * 0.3)) % (ICE_Y + 30));
    ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3) * 0.7, 0, 6.29); ctx.fill();
  }
}

function drawLakeFloor(ctx, run, now) {
  const spot = currentSpot(run);
  const floor = WATER_TOP + spot.floorY * (VIEW_H - WATER_TOP - 26);
  // Sediment bed.
  ctx.fillStyle = '#0a2c3e';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  ctx.lineTo(0, floor + 26);
  for (let x = 0; x <= PANEL_X; x += 60) {
    ctx.lineTo(x, floor + 16 + Math.sin(x * 0.02 + spot.depthM) * 9);
  }
  ctx.lineTo(PANEL_X, VIEW_H);
  ctx.closePath(); ctx.fill();
  // Rocks.
  ctx.fillStyle = '#123c50';
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 108 + ((i * 41) % 30);
    ctx.beginPath();
    ctx.ellipse(x, floor + 26, 30 + (i % 3) * 12, 13 + (i % 2) * 6, 0, 3.14, 6.29);
    ctx.fill();
  }
  if (spot.scenery === 'reeds') {
    for (let i = 0; i < 16; i++) {
      const x = 26 + i * 60 + ((i * 29) % 22);
      const h = 120 + ((i * 47) % 90);
      ctx.strokeStyle = i % 2 ? '#2e7a5e' : '#3f9a6e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, floor + 30);
      ctx.quadraticCurveTo(x + Math.sin(now + i) * 9, floor + 30 - h * 0.6, x + Math.sin(now * 0.8 + i * 2) * 14, floor + 30 - h);
      ctx.stroke();
      if (i % 3 === 0) { // cattail head poking through the ice line
        ctx.fillStyle = '#6b4a2a';
        rr(ctx, x - 4, ICE_Y - 34, 8, 30, 4); ctx.fill();
      }
    }
  } else if (spot.scenery === 'pine') {
    // The drowned pine: trunk leaning across the frame, bare branches.
    ctx.strokeStyle = '#2c2418';
    ctx.lineCap = 'round';
    ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(120, floor + 34); ctx.lineTo(560, floor - 190); ctx.stroke();
    ctx.lineWidth = 8;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const x = 170 + t * 360, y = floor + 10 - t * 185;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + 66 - i * 5, y - 52 - (i % 3) * 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x - 44, y - 40 - (i % 2) * 20); ctx.stroke();
    }
    ctx.lineCap = 'butt';
  } else {
    // Deep crack: glowing fissure in the lake bed.
    ctx.strokeStyle = 'rgba(90,240,255,0.75)';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#5ae8ff'; ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(80, floor + 40); ctx.lineTo(330, floor + 24);
    ctx.lineTo(560, floor + 42); ctx.lineTo(880, floor + 26);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // Rising bubbles.
  ctx.strokeStyle = 'rgba(200,240,255,0.5)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const x = (i * 167) % PANEL_X;
    const y = VIEW_H - ((i * 113 + now * 26 * (1 + (i % 3) * 0.35)) % (VIEW_H - WATER_TOP - 30));
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3) * 1.4, 0, 6.29); ctx.stroke();
  }
}

// One fish, drawn facing +x, length L. Patterns make the species legible.
export function drawFish(ctx, x, y, length, dir, species, now, opts = {}) {
  const sp = typeof species === 'string' ? speciesById(species) : species;
  const L = length;
  const wag = Math.sin(now * (opts.thrash ? 16 : 6) + (opts.phase || 0)) * (opts.thrash ? 0.34 : 0.16);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.glow) { ctx.shadowColor = opts.glow; ctx.shadowBlur = 22; }
  if (opts.silhouette) ctx.globalAlpha = 0.55;

  const bodyCol = opts.silhouette ? '#0a2438' : sp.body;
  const bellyCol = opts.silhouette ? '#0a2438' : sp.belly;
  const markCol = opts.silhouette ? '#0a2438' : sp.mark;
  const finCol = opts.silhouette ? '#0a2438' : sp.fin;

  const depthRatio = { perch: 0.42, trout: 0.34, pike: 0.24, burbot: 0.26, sturgeon: 0.30, koi: 0.36, moon: 0.30 }[sp.shape];
  const H = L * depthRatio;

  // Tail.
  ctx.fillStyle = finCol;
  ctx.beginPath();
  const tailLen = sp.shape === 'sturgeon' || sp.shape === 'moon' ? L * 0.30 : L * 0.24;
  const tailTop = sp.shape === 'sturgeon' || sp.shape === 'moon' ? -H * 1.25 : -H * 0.95;
  ctx.moveTo(-L * 0.42, 0);
  ctx.lineTo(-L * 0.42 - tailLen, tailTop + wag * L * 0.22);
  ctx.lineTo(-L * 0.42 - tailLen * 0.72, wag * L * 0.22);
  ctx.lineTo(-L * 0.42 - tailLen, H * 0.8 + wag * L * 0.22);
  ctx.closePath(); ctx.fill();

  // Body.
  const bg = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bg.addColorStop(0, bodyCol); bg.addColorStop(0.72, bodyCol); bg.addColorStop(1, bellyCol);
  ctx.fillStyle = bg;
  ctx.beginPath();
  if (sp.shape === 'burbot') {
    // Eel body: a sine ribbon thick at the head, tapering to the tail.
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      const px = L * 0.5 - t * L * 0.98;
      const py = Math.sin(t * 5.2 + now * 5) * H * 0.34 * t;
      const th = H * 0.5 * (1 - t * 0.72);
      if (i === 0) ctx.moveTo(px, py - th); else ctx.lineTo(px, py - th);
    }
    for (let i = 14; i >= 0; i--) {
      const t = i / 14;
      const px = L * 0.5 - t * L * 0.98;
      const py = Math.sin(t * 5.2 + now * 5) * H * 0.34 * t;
      const th = H * 0.5 * (1 - t * 0.72);
      ctx.lineTo(px, py + th);
    }
    ctx.closePath(); ctx.fill();
  } else {
    ctx.moveTo(L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.30, -H * 0.58, -L * 0.05, -H * 0.5);
    ctx.quadraticCurveTo(-L * 0.36, -H * 0.42, -L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.36, H * 0.42, -L * 0.05, H * 0.5);
    ctx.quadraticCurveTo(L * 0.30, H * 0.56, L * 0.52, 0);
    ctx.closePath(); ctx.fill();
  }

  // Snouts: pike duckbill, sturgeon point with whiskers.
  if (sp.shape === 'pike') {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(L * 0.34, -H * 0.20);
    ctx.lineTo(L * 0.72, -H * 0.05);
    ctx.lineTo(L * 0.70, H * 0.10);
    ctx.lineTo(L * 0.34, H * 0.22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = markCol; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(L * 0.40, H * 0.08); ctx.lineTo(L * 0.70, H * 0.06); ctx.stroke();
  }
  if (sp.shape === 'sturgeon' || sp.shape === 'moon') {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(L * 0.36, -H * 0.24);
    ctx.lineTo(L * 0.68, H * 0.02);
    ctx.lineTo(L * 0.36, H * 0.30);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = bellyCol; ctx.lineWidth = 2.4;
    for (const off of [-0.06, 0.10]) {
      ctx.beginPath();
      ctx.moveTo(L * 0.55, H * off);
      ctx.quadraticCurveTo(L * 0.62, H * (off + 0.24), L * 0.56, H * (off + 0.42));
      ctx.stroke();
    }
    // Armour scutes along the back and flank.
    ctx.fillStyle = markCol;
    for (let i = 0; i < 7; i++) {
      const sx = L * 0.30 - i * L * 0.115;
      ctx.beginPath();
      ctx.moveTo(sx, -H * 0.52); ctx.lineTo(sx - L * 0.045, -H * 0.30); ctx.lineTo(sx + L * 0.045, -H * 0.30);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx - L * 0.03, -H * 0.02); ctx.lineTo(sx - L * 0.07, H * 0.14); ctx.lineTo(sx + L * 0.01, H * 0.14);
      ctx.closePath(); ctx.fill();
    }
    if (sp.shape === 'moon') {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.arc(L * 0.05, -H * 0.12, H * 0.17, 0, 6.29); ctx.fill();
      ctx.fillStyle = bodyCol;
      ctx.beginPath(); ctx.arc(L * 0.10, -H * 0.17, H * 0.15, 0, 6.29); ctx.fill();
    }
  }

  // Patterns, clipped to a body-ish ellipse.
  if (!opts.silhouette) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.48, H * 0.52, 0, 0, 6.29);
    ctx.clip();
    if (sp.shape === 'perch') {
      ctx.fillStyle = markCol;
      for (let i = 0; i < 6; i++) {
        const sx = L * 0.30 - i * L * 0.13;
        ctx.beginPath();
        ctx.moveTo(sx, -H * 0.6); ctx.lineTo(sx - L * 0.05, H * 0.6);
        ctx.lineTo(sx - L * 0.11, H * 0.6); ctx.lineTo(sx - L * 0.06, -H * 0.6);
        ctx.closePath(); ctx.fill();
      }
    } else if (sp.shape === 'trout' || sp.shape === 'pike') {
      ctx.fillStyle = markCol;
      for (let i = 0; i < 26; i++) {
        const sx = L * 0.36 - ((i * 37) % 80) / 100 * L * 0.85;
        const sy = -H * 0.34 + ((i * 53) % 68) / 100 * H;
        ctx.beginPath(); ctx.arc(sx, sy, (sp.shape === 'pike' ? 1.7 : 2.6) + (i % 3) * 0.8, 0, 6.29); ctx.fill();
      }
      if (sp.shape === 'trout') {
        ctx.fillStyle = 'rgba(232,130,150,0.55)';
        ctx.fillRect(-L * 0.46, -H * 0.10, L * 0.92, H * 0.20);
      }
    } else if (sp.shape === 'burbot') {
      ctx.fillStyle = markCol;
      for (let i = 0; i < 18; i++) {
        const sx = L * 0.38 - ((i * 43) % 85) / 100 * L * 0.9;
        const sy = -H * 0.3 + ((i * 61) % 60) / 100 * H;
        ctx.beginPath(); ctx.ellipse(sx, sy, 7 + (i % 3) * 3, 4.5, 0.4, 0, 6.29); ctx.fill();
      }
    } else if (sp.shape === 'koi') {
      ctx.fillStyle = markCol;
      for (const [px, py, pr] of [[0.22, -0.16, 0.16], [-0.08, 0.08, 0.20], [-0.32, -0.10, 0.13]]) {
        ctx.beginPath(); ctx.ellipse(L * px, H * py, L * pr * 0.6, H * pr, 0.3, 0, 6.29); ctx.fill();
      }
    }
    ctx.restore();
  }

  // Fins.
  ctx.fillStyle = finCol;
  ctx.globalAlpha *= 0.92;
  ctx.beginPath(); // dorsal
  const dorsalBack = sp.shape === 'pike' ? -L * 0.34 : L * 0.02;
  ctx.moveTo(dorsalBack + L * 0.16, -H * 0.44);
  ctx.quadraticCurveTo(dorsalBack, -H * (sp.shape === 'perch' ? 1.0 : 0.82), dorsalBack - L * 0.18, -H * 0.40);
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); // pectoral, paddling
  const pad = Math.sin(now * 7 + (opts.phase || 0)) * 0.3;
  ctx.moveTo(L * 0.22, H * 0.18);
  ctx.quadraticCurveTo(L * 0.10, H * (0.55 + pad * 0.2), -L * 0.02, H * 0.52);
  ctx.quadraticCurveTo(L * 0.10, H * 0.30, L * 0.22, H * 0.18);
  ctx.fill();
  ctx.globalAlpha = opts.silhouette ? 0.55 : 1;

  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(L * 0.30, 0, H * 0.36, -1.1, 1.1);
  ctx.stroke();
  if (!opts.silhouette) {
    ctx.fillStyle = '#10161c';
    ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.14, Math.max(2.6, L * 0.028), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.39, -H * 0.18, Math.max(1, L * 0.010), 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

const FISH_LENGTH = { perch: 58, trout: 78, pike: 118, burbot: 104, sturgeon: 158, koi: 72, moon: 184 };

function drawAmbientFish(ctx, run, now) {
  for (const fish of run.ambient) {
    const x = 40 + fish.x * (PANEL_X - 80);
    const y = WATER_TOP + 46 + fish.y * (VIEW_H - WATER_TOP - 120) + Math.sin(now * 1.4 + fish.wob) * 7;
    drawFish(ctx, x, y, FISH_LENGTH[fish.speciesId] * fish.size, fish.dir, fish.speciesId, now, { phase: fish.wob });
  }
}

function rodTip(run, now) {
  const bend = run.phase === 'reeling' && run.hooked
    ? Math.min(1, run.hooked.tension) * 44
    : run.phase === 'charging' ? run.power * 16 : 6;
  return { x: HOLE_X + 62 - bend * 0.4, y: 168 + bend + Math.sin(now * 1.8) * 2 };
}

function drawAngler(ctx, run, now) {
  const x = HOLE_X - 118, iceTop = ICE_Y - 4;
  // Lantern glow pool on the snow.
  const glow = ctx.createRadialGradient(x - 66, iceTop - 16, 4, x - 66, iceTop - 16, 150);
  glow.addColorStop(0, 'rgba(255,190,90,0.42)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 220, iceTop - 170, 310, 180);

  // Stool bucket and tackle box.
  ctx.fillStyle = '#31556e';
  rr(ctx, x - 26, iceTop - 44, 52, 44, 6); ctx.fill();
  ctx.fillStyle = '#24404f';
  rr(ctx, x - 26, iceTop - 44, 52, 10, 5); ctx.fill();
  ctx.fillStyle = '#8a4a2e';
  rr(ctx, x - 118, iceTop - 30, 56, 30, 5); ctx.fill();
  ctx.fillStyle = '#c9a24a';
  rr(ctx, x - 118, iceTop - 30, 56, 8, 4); ctx.fill();

  // Legs in snow pants, boots toward the hole.
  ctx.strokeStyle = '#2e3d55';
  ctx.lineWidth = 21; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 6, iceTop - 52); ctx.lineTo(x + 52, iceTop - 34); ctx.lineTo(x + 56, iceTop - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, iceTop - 50); ctx.lineTo(x + 30, iceTop - 26); ctx.lineTo(x + 30, iceTop - 4); ctx.stroke();
  ctx.fillStyle = '#1c2733';
  rr(ctx, x + 44, iceTop - 14, 34, 13, 5); ctx.fill();
  rr(ctx, x + 18, iceTop - 12, 32, 12, 5); ctx.fill();

  // Parka body, leaning with the fight.
  const lean = run.phase === 'reeling' && run.hooked ? Math.min(1, run.hooked.tension) * 9 : 0;
  ctx.save();
  ctx.translate(x, iceTop - 46);
  ctx.rotate((6 + lean) * Math.PI / 180);
  const parka = ctx.createLinearGradient(0, -96, 0, 0);
  parka.addColorStop(0, '#c8402e'); parka.addColorStop(1, '#96281c');
  ctx.fillStyle = parka;
  ctx.beginPath();
  ctx.moveTo(-30, 2);
  ctx.quadraticCurveTo(-38, -58, -18, -88);
  ctx.quadraticCurveTo(8, -102, 28, -84);
  ctx.quadraticCurveTo(40, -44, 30, 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f0e2cc'; // fur trim
  ctx.fillRect(-4, -92, 9, 92);
  ctx.fillStyle = '#7a1f14';
  ctx.fillRect(-32, -34, 64, 9); // belt
  // Head inside fur hood.
  ctx.fillStyle = '#e8d9bd';
  ctx.beginPath(); ctx.arc(12, -102, 27, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(17, -100, 19, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#31556e'; // knit hat
  ctx.beginPath(); ctx.arc(15, -108, 19, 3.3, 6.1); ctx.fill();
  ctx.fillRect(-3, -114, 38, 8);
  ctx.fillStyle = '#20262c';
  ctx.beginPath(); ctx.arc(26, -100, 2.4, 0, 6.29); ctx.fill(); // eye
  ctx.strokeStyle = '#a86a4a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(27, -91, 5, 0.3, 2.2); ctx.stroke(); // grin
  ctx.fillStyle = 'rgba(240,130,110,0.6)';
  ctx.beginPath(); ctx.arc(30, -94, 4.5, 0, 6.29); ctx.fill(); // cold cheek
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#b03324';
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(20, -70); ctx.lineTo(58, -44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -52); ctx.lineTo(48, -30); ctx.stroke();
  ctx.fillStyle = '#e8b23a'; // mittens
  ctx.beginPath(); ctx.arc(60, -43, 10, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(50, -29, 9, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.lineCap = 'butt';

  // Breath puffs.
  for (let i = 0; i < 3; i++) {
    const t = (now * 0.55 + i / 3) % 1;
    ctx.globalAlpha = 0.35 * (1 - t);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 46 + t * 30, iceTop - 148 - t * 12, 4 + t * 9, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lantern.
  ctx.fillStyle = '#2c343c';
  rr(ctx, x - 80, iceTop - 40, 26, 40, 5); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  rr(ctx, x - 75, iceTop - 33, 16, 24, 4); ctx.fill();
  ctx.strokeStyle = '#2c343c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x - 67, iceTop - 42, 10, 3.14, 6.29); ctx.stroke();

  // Landed fish laid on the ice beside the hole.
  const pile = run.catchLog.slice(-5);
  pile.forEach((entry, i) => {
    drawFish(ctx, HOLE_X + 118 + (i % 3) * 58, ICE_Y - 8 - Math.floor(i / 3) * 17,
      52, i % 2 ? -1 : 1, entry.speciesId, now * 0.2, {});
  });
}

function drawRodAndLine(ctx, run, now) {
  const tip = rodTip(run, now);
  const grip = { x: HOLE_X - 56, y: ICE_Y - 92 };
  // Rod blank with guides, bending toward the hole under load.
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 22, grip.y + 14);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tip.y) - 26, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 8, 8, 0, 6.29); ctx.fill(); // reel
  ctx.lineCap = 'butt';

  const fishing = ['waiting', 'bite', 'reeling'].includes(run.phase);
  if (!fishing) return;

  let end;
  if (run.phase === 'reeling' && run.hooked) end = hookedPoint(run, now);
  else end = baitPoint(run);
  const tension = run.hooked ? run.hooked.tension : 0.12;
  const surging = run.hooked && run.hooked.surge > 0;
  const jitter = surging || tension > 0.8 ? Math.sin(now * 60) * 2.4 : 0;
  const lineCol = tension > 0.85 ? '#ff5040' : tension > 0.55 ? '#ffb03a' : 'rgba(240,248,255,0.92)';
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = tension > 0.55 ? 3 : 2;
  if (tension > 0.85) { ctx.shadowColor = '#ff5040'; ctx.shadowBlur = 9; }
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(HOLE_X + jitter, ICE_Y + 4);
  ctx.lineTo(end.x + jitter, end.y);
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Bobber riding the hole, dipping on nibbles, drowning on the bite.
  const dip = run.phase === 'bite' ? 7 : run.bait ? run.bait.nibble * 4 : Math.sin(now * 2.4) * 1.6;
  ctx.fillStyle = '#e8402e';
  ctx.beginPath(); ctx.arc(HOLE_X, ICE_Y + 1 + dip, 7, 3.14, 6.29); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(HOLE_X, ICE_Y + 1 + dip, 7, 0, 3.14); ctx.fill();
  const ripple = run.phase === 'bite' ? 1 : run.bait ? run.bait.nibble : 0.25;
  if (ripple > 0.05) {
    for (let i = 0; i < 3; i++) {
      const r = 16 + ((now * 26 + i * 17) % 44);
      ctx.strokeStyle = 'rgba(210,245,255,' + (0.65 * ripple * (1 - r / 66)) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(HOLE_X, ICE_Y + 4, r, r * 0.26, 0, 0, 6.29); ctx.stroke();
    }
  }
}

function drawBaitAndVisitor(ctx, run, now) {
  if (run.phase !== 'waiting' && run.phase !== 'bite') return;
  const bait = baitPoint(run);
  const jigLift = run.bait ? run.bait.jig * 20 : 0;
  const by = bait.y - jigLift + Math.sin(now * 3) * 3;
  const stats = statsOf(run);
  // The curious visitor: a silhouette that closes in as interest grows.
  const interest = run.bait ? run.bait.interest : 0;
  const visitorSpecies = run.phase === 'bite' && run.bait.speciesId ? run.bait.speciesId : 'trout';
  const gap = run.phase === 'bite' ? 34 : 190 - interest * 140;
  const vx = bait.x + gap;
  const vy = by + Math.sin(now * 2.1) * 9;
  drawFish(ctx, vx, vy, FISH_LENGTH[visitorSpecies] * 0.92, -1, visitorSpecies, now,
    run.phase === 'bite' ? { thrash: true } : { silhouette: interest < 0.75 });
  // Bait: glowing jig or plain worm.
  if (stats.glowLure) {
    const g = ctx.createRadialGradient(bait.x, by, 2, bait.x, by, 44);
    g.addColorStop(0, 'rgba(120,255,190,0.85)');
    g.addColorStop(1, 'rgba(120,255,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(bait.x - 46, by - 46, 92, 92);
  }
  ctx.fillStyle = stats.glowLure ? '#7dffbe' : '#e88aa0';
  ctx.beginPath(); ctx.ellipse(bait.x, by, 11, 5.5, 0.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#dfe8ee'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(bait.x + 8, by + 7, 6, 0.4, 4.4); ctx.stroke();
  // Interest hearts of curiosity: small bubbles rising from the visitor.
  if (interest > 0.25 && run.phase === 'waiting') {
    ctx.fillStyle = 'rgba(255,220,130,0.9)';
    text(ctx, interest > 0.8 ? '?!' : '?', vx - 8, vy - 42, 26, '#ffd98a', 'center', '700');
  }
  if (run.phase === 'bite') {
    const pulse = 1 + Math.sin(now * 14) * 0.16;
    ctx.save();
    ctx.translate(HOLE_X + 44, ICE_Y - 74);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff5040';
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, 6.29); ctx.fill();
    text(ctx, '!', 0, 13, 38, '#ffffff', 'center', '700');
    ctx.restore();
    text(ctx, 'STRIKE! SPACE', HOLE_X + 44, ICE_Y - 112, 25, '#ffe9a8', 'center', '700');
  }
}

function drawHookedFish(ctx, run, now) {
  if (run.phase !== 'reeling' || !run.hooked) return;
  const h = run.hooked;
  const p = hookedPoint(run, now);
  const surging = h.surge > 0;
  const sizeScale = 0.85 + (h.kg / h.species.maxKg) * 0.8; // giants look giant
  if (surging) {
    ctx.strokeStyle = 'rgba(255,80,64,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, FISH_LENGTH[h.species.id] * sizeScale * 0.62, 52, 0, 0, 6.29);
    ctx.stroke();
    text(ctx, 'SURGE — RELEASE!', p.x, p.y - 74, 24, '#ff7a66', 'center', '700');
    // Direction arrow: the fish is diving away from the hole.
    ctx.fillStyle = '#ff7a66';
    ctx.beginPath();
    ctx.moveTo(p.x + 92, p.y); ctx.lineTo(p.x + 66, p.y - 13); ctx.lineTo(p.x + 66, p.y + 13);
    ctx.closePath(); ctx.fill();
  }
  drawFish(ctx, p.x, p.y, FISH_LENGTH[h.species.id] * sizeScale,
    Math.sin(now * 1.7) > 0 ? 1 : -1, h.species, now,
    { thrash: surging, glow: surging ? '#ff5040' : null });
  text(ctx, h.species.name + '  ' + h.kg.toFixed(1) + ' kg', p.x, p.y + 62, 19, '#eaf6ff', 'center', '700');
}

function drawHud(ctx, run, now, ui) {
  const phase = currentPhase(run);
  // Top bar.
  ctx.fillStyle = 'rgba(6,18,32,0.72)';
  rr(ctx, 14, 12, PANEL_X - 28, 62, 14); ctx.fill();
  text(ctx, 'AURORA ICEHOLE', 30, 40, 21, '#bfe9ff', 'left', '700');
  text(ctx, clockLabel(run.minute), 30, 66, 19, '#ffd98a', 'left', '700');
  text(ctx, run.phase === 'dawn' ? 'Dawn' : phase.name, 108, 66, 17, '#d8ecfa');
  // Spot tabs.
  SPOTS.forEach((spot, i) => {
    const x = 330 + i * 168;
    const active = i === run.spotIndex;
    ctx.fillStyle = active ? 'rgba(64,180,220,0.85)' : 'rgba(30,60,86,0.8)';
    rr(ctx, x, 22, 158, 42, 10); ctx.fill();
    text(ctx, spot.key + ' ' + spot.name, x + 79, 41, 15.5, active ? '#06222e' : '#cfe8f8', 'center', '700');
    text(ctx, spot.depthM + ' m deep', x + 79, 58, 12.5, active ? '#0a3a4a' : '#8fb8cc', 'center');
  });
  // Catch counter and coins, always visible.
  text(ctx, 'CATCH ' + run.catchLog.length, PANEL_X - 30, 40, 22, '#ffe9a8', 'right', '700');
  text(ctx, run.totalValue + ' coins of fish', PANEL_X - 30, 66, 16, '#d8ecfa', 'right');

  // Night progress: dusk to dawn.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, 14, 82, PANEL_X - 28, 7, 3); ctx.fill();
  const grad = ctx.createLinearGradient(14, 0, PANEL_X - 14, 0);
  grad.addColorStop(0, '#e88a52'); grad.addColorStop(0.5, '#40ffb0'); grad.addColorStop(1, '#ffd98a');
  ctx.fillStyle = grad;
  rr(ctx, 14, 82, (PANEL_X - 28) * Math.min(1, run.minute / 840), 7, 3); ctx.fill();

  // Event pills: Aurora Storm and combo streak, readable at a glance.
  let pillX = 14;
  if (!run.shopOpen && stormAt(run.minute)) {
    const label = 'AURORA STORM x2 COINS · rare fish rising · til 02:30';
    const w = 30 + label.length * 8.6;
    const pulse = 0.82 + Math.sin(now * 5) * 0.18;
    ctx.fillStyle = 'rgba(16,90,64,' + (0.88 * pulse) + ')';
    rr(ctx, pillX, 96, w, 34, 17); ctx.fill();
    ctx.strokeStyle = '#40ffb0'; ctx.lineWidth = 2;
    rr(ctx, pillX, 96, w, 34, 17); ctx.stroke();
    text(ctx, label, pillX + w / 2, 119, 17, '#d8ffe9', 'center', '700');
    pillX += w + 12;
  }
  if (!run.shopOpen && run.streak >= 2) {
    const mult = comboMultiplier(run.streak);
    const label = 'COMBO x' + run.streak + ' · +' + Math.round((mult - 1) * 100) + '% coins';
    const w = 30 + label.length * 8.6;
    ctx.fillStyle = 'rgba(96,44,8,0.92)';
    rr(ctx, pillX, 96, w, 34, 17); ctx.fill();
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2;
    rr(ctx, pillX, 96, w, 34, 17); ctx.stroke();
    text(ctx, label, pillX + w / 2, 119, 17, '#ffe2b0', 'center', '700');
  }

  if (run.messageT > 0 && run.message) {
    ctx.fillStyle = 'rgba(6,18,32,0.78)';
    const w = Math.min(PANEL_X - 80, 24 + run.message.length * 9.2);
    const pills = !run.shopOpen && (stormAt(run.minute) || run.streak >= 2);
    const my = pills ? 140 : 100;
    const mx = pills ? Math.min(PANEL_X - w - 14, 500) : (PANEL_X - w) / 2;
    rr(ctx, mx, my, w, 38, 12); ctx.fill();
    text(ctx, run.message, mx + w / 2, my + 25, 19, '#fff3d0', 'center', '600');
  }

  // Cast power meter.
  if (run.phase === 'charging') {
    const x = HOLE_X - 190, y = 150;
    ctx.fillStyle = 'rgba(6,18,32,0.8)';
    rr(ctx, x - 14, y - 34, 300, 86, 14); ctx.fill();
    text(ctx, 'CAST POWER — release to drop the bait', x, y - 12, 16, '#d8ecfa', 'left', '700');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, x, y, 272, 20, 9); ctx.fill();
    const pg = ctx.createLinearGradient(x, 0, x + 272, 0);
    pg.addColorStop(0, '#57c8e8'); pg.addColorStop(0.7, '#ffd98a'); pg.addColorStop(1, '#ff7a4a');
    ctx.fillStyle = pg;
    rr(ctx, x, y, 272 * run.power, 20, 9); ctx.fill();
    text(ctx, run.power > 0.75 ? 'DEEP — sturgeon water' : run.power > 0.4 ? 'mid-depth' : 'shallow', x, y + 42, 15, '#ffe9a8');
  }

  // Tension meter: the heart of the fight.
  if (run.phase === 'reeling' && run.hooked) {
    const h = run.hooked;
    const stats = statsOf(run);
    const x = 120, y = VIEW_H - 86, w = 640;
    ctx.fillStyle = 'rgba(6,18,32,0.82)';
    rr(ctx, x - 18, y - 46, w + 36, 104, 16); ctx.fill();
    const surging = h.surge > 0;
    text(ctx, surging ? 'LINE TENSION — RELEASE THE KEY!' : 'LINE TENSION — hold SPACE to reel',
      x, y - 18, 20, surging ? '#ff7a66' : '#d8ecfa', 'left', '700');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y, w, 26, 12); ctx.fill();
    const frac = Math.min(1, h.tension / stats.tensionLimit);
    const tg = ctx.createLinearGradient(x, 0, x + w, 0);
    tg.addColorStop(0, '#4ad08a'); tg.addColorStop(0.55, '#ffd23a'); tg.addColorStop(0.85, '#ff7a3a'); tg.addColorStop(1, '#ff3040');
    ctx.fillStyle = tg;
    rr(ctx, x, y, w * frac, 26, 12); ctx.fill();
    // Snap zone marker.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + w * 0.97, y - 5, 3, 36);
    text(ctx, 'SNAP', x + w, y - 8, 13, '#ff9a8a', 'right', '700');
    // Fish stamina.
    text(ctx, 'fish stamina', x, y + 48, 14, '#9fc4d8');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x + 104, y + 36, 300, 12, 6); ctx.fill();
    ctx.fillStyle = '#57c8e8';
    rr(ctx, x + 104, y + 36, 300 * Math.max(0, h.stamina / h.staminaMax), 12, 6); ctx.fill();
    text(ctx, h.distance > 0.5 ? 'deep below the ice' : h.distance > 0.2 ? 'rising…' : 'at the hole!',
      x + w, y + 48, 15, '#ffe9a8', 'right', '700');
  }

  if (run.paused) {
    ctx.fillStyle = 'rgba(4,12,22,0.55)';
    ctx.fillRect(0, 0, PANEL_X, VIEW_H);
    text(ctx, 'PAUSED — P to resume', PANEL_X / 2, 400, 34, '#ffffff', 'center', '700');
  }
  if (ui.muted) text(ctx, 'muted (M)', 30, VIEW_H - 18, 14, 'rgba(220,240,255,0.7)');
}

function drawCatchLogPanel(ctx, run) {
  const x = PANEL_X;
  const g = ctx.createLinearGradient(x, 0, VIEW_W, 0);
  g.addColorStop(0, '#10283c'); g.addColorStop(1, '#0a1c2c');
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, VIEW_W - x, VIEW_H);
  ctx.fillStyle = 'rgba(120,220,255,0.35)';
  ctx.fillRect(x, 0, 3, VIEW_H);

  text(ctx, "TONIGHT'S CATCH", x + 22, 42, 20, '#bfe9ff', 'left', '700');
  text(ctx, run.catchLog.length + ' fish · ' + run.totalValue + ' coins', x + 22, 68, 17, '#ffd98a', 'left', '700');
  text(ctx, 'purse: ' + run.coins + ' coins', x + 22, 92, 15, '#9fc4d8');

  const entries = run.catchLog.slice(-6).reverse();
  if (!entries.length) {
    text(ctx, 'The log is empty.', x + 22, 140, 16, '#7fa4ba');
    text(ctx, 'First fish of the night', x + 22, 164, 16, '#7fa4ba');
    text(ctx, 'is still down there…', x + 22, 188, 16, '#7fa4ba');
  }
  entries.forEach((entry, i) => {
    const y = 126 + i * 47;
    const sp = speciesById(entry.speciesId);
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.09)';
    rr(ctx, x + 14, y - 24, VIEW_W - x - 28, 46, 10); ctx.fill();
    drawFish(ctx, x + 52, y - 1, 56, 1, sp, 1.2, {});
    text(ctx, entry.name + (entry.trophy ? ' ★' : ''), x + 92, y - 4, 15.5,
      entry.speciesId === 'moon' ? '#cfe0ff' : entry.speciesId === 'koi' ? '#ffd23a' : '#eaf6ff', 'left', '700');
    text(ctx, entry.kg.toFixed(1) + ' kg · ' + entry.clock, x + 92, y + 15, 13, '#9fc4d8');
    text(ctx, '+' + entry.coins, VIEW_W - 26, y + 2, 17, '#ffd98a', 'right', '700');
  });

  // Species album: seven silhouettes, lit as each species is landed.
  const albumY = 126 + 6 * 47 + 8;
  const found = new Set(run.catchLog.map((c) => c.speciesId));
  text(ctx, 'SPECIES ALBUM', x + 22, albumY, 15, '#bfe9ff', 'left', '700');
  text(ctx, albumCount(run) + ' / 7', VIEW_W - 26, albumY, 16,
    albumCount(run) === 7 ? '#ffd23a' : '#ffd98a', 'right', '700');
  Object.keys(SPECIES).forEach((id, i) => {
    const cx = x + 31 + i * 41;
    const cy = albumY + 24;
    ctx.fillStyle = found.has(id) ? 'rgba(255,217,138,0.16)' : 'rgba(255,255,255,0.05)';
    rr(ctx, cx - 18, cy - 15, 36, 30, 8); ctx.fill();
    if (found.has(id)) {
      drawFish(ctx, cx, cy, 25, 1, SPECIES[id], 1.2, {});
    } else {
      drawFish(ctx, cx, cy, 25, 1, SPECIES[id], 1.2, { silhouette: true });
      text(ctx, '?', cx, cy + 5, 14, '#7fa4ba', 'center', '700');
    }
  });

  const gearY = albumY + 62;
  text(ctx, 'GEAR', x + 22, gearY, 17, '#bfe9ff', 'left', '700');
  text(ctx, '[B] shop', VIEW_W - 26, gearY, 15, '#ffd98a', 'right', '700');
  GEAR_SHOP.forEach((item, i) => {
    const y = gearY + 23 + i * 21;
    const owned = run.owned.has(item.id);
    const label = item.id === 'chum'
      ? (run.chum > 0 ? '✓ ' : '· ') + item.name + (run.chum > 0 ? ' x' + run.chum : '')
      : (owned ? '✓ ' : '· ') + item.name;
    text(ctx, label, x + 22, y, 15,
      owned || (item.id === 'chum' && run.chum > 0) ? '#8ae8b0' : '#6f93a8');
    if (!owned) text(ctx, item.price + 'c', VIEW_W - 26, y, 14, '#9fc4d8', 'right');
  });

  const helpY = gearY + 23 + GEAR_SHOP.length * 21 + 22;
  ctx.fillStyle = 'rgba(255,220,130,0.10)';
  rr(ctx, x + 14, helpY - 22, VIEW_W - x - 28, 62, 10); ctx.fill();
  text(ctx, 'LEGEND: Moon Sturgeon', x + 24, helpY, 15, '#cfe0ff', 'left', '700');
  text(ctx, 'Aurora Peak · Deep Crack · deep cast', x + 24, helpY + 20, 13, '#9fc4d8');

  text(ctx, 'hold SPACE cast · tap jig · strike !', x + 22, VIEW_H - 52, 13.5, '#7fa4ba');
  text(ctx, 'hold reel, release on surge · 1/2/3 spot', x + 22, VIEW_H - 32, 13.5, '#7fa4ba');
  text(ctx, 'B shop · X recast · P pause · M mute', x + 22, VIEW_H - 12, 13.5, '#7fa4ba');
}

function drawShop(ctx, run) {
  if (!run.shopOpen) return;
  // Left slide-over: the hole, line and water column stay in view.
  const x = 24, y = 108, w = 412, h = 596;
  ctx.fillStyle = 'rgba(8,24,38,0.94)';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.65)'; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
  text(ctx, 'GEAR SHOP', x + 28, y + 46, 27, '#ffe9a8', 'left', '700');
  text(ctx, 'the tackle sled · purse ' + run.coins + ' coins', x + 28, y + 74, 16, '#9fc4d8');
  text(ctx, 'press 1-6 to buy · B to close', x + 28, y + 96, 15, '#9fc4d8');
  GEAR_SHOP.forEach((item, i) => {
    const ry = y + 112 + i * 78;
    const owned = run.owned.has(item.id);
    const afford = run.coins >= item.price;
    ctx.fillStyle = owned ? 'rgba(90,220,150,0.13)' : 'rgba(255,255,255,0.06)';
    rr(ctx, x + 18, ry, w - 36, 68, 12); ctx.fill();
    text(ctx, String(i + 1), x + 44, ry + 44, 25, owned ? '#8ae8b0' : '#ffd98a', 'center', '700');
    const nameLabel = item.id === 'chum' && run.chum > 0
      ? item.name + ' x' + run.chum : item.name;
    text(ctx, nameLabel, x + 72, ry + 29, 19, '#eaf6ff', 'left', '700');
    text(ctx, item.desc, x + 72, ry + 53, 13.5, '#9fc4d8');
    text(ctx, owned ? 'FITTED \u2713' : item.price + 'c', x + w - 34, ry + 29, 17,
      owned ? '#8ae8b0' : afford ? '#ffd98a' : '#e88a7a', 'right', '700');
  });
}

function drawCatchCard(ctx, run, now) {
  if (run.phase !== 'caught' || !run.lastCatch) return;
  const entry = run.lastCatch;
  const sp = speciesById(entry.speciesId);
  const legend = entry.speciesId === 'moon';
  const big = legend || entry.trophy || entry.speciesId === 'koi';
  // Celebration rays behind the card for trophy / rare / legend catches.
  if (big) {
    const cx = PANEL_X / 2, cy = 520;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.12);
    for (let i = 0; i < 18; i++) {
      ctx.rotate((Math.PI * 2) / 18);
      ctx.fillStyle = i % 2 ? 'rgba(255,210,58,0.10)' : 'rgba(120,255,200,0.07)';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(430, -26); ctx.lineTo(430, 26);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Deterministic sparkles so the moment reads in a still screenshot.
    for (let i = 0; i < 42; i++) {
      const a = i * 2.39996;
      const r = 90 + ((i * 97) % 300);
      const sx = cx + Math.cos(a) * r * 1.25;
      const sy = cy + Math.sin(a) * r * 0.72;
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(now * 3 + i));
      ctx.globalAlpha = tw;
      ctx.fillStyle = i % 3 ? '#ffd98a' : '#8affd8';
      ctx.beginPath(); ctx.arc(sx, sy, 2 + (i % 3), 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // The fish itself, flopping on the ice by the hole — giants sprawl.
  drawFish(ctx, HOLE_X + 170, ICE_Y - 20,
    FISH_LENGTH[entry.speciesId] * (legend ? 1.35 : 0.95), 1, sp, now,
    { thrash: true, glow: legend ? '#b9c8ff' : entry.speciesId === 'koi' ? '#ffd23a' : null });
  const x = 196, y = 398, w = 580, h = 244;
  ctx.fillStyle = 'rgba(8,24,38,0.94)';
  rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = legend ? '#cfe0ff' : entry.trophy ? '#ffd23a' : 'rgba(140,220,255,0.6)';
  ctx.lineWidth = legend ? 4 : 3;
  rr(ctx, x, y, w, h, 22); ctx.stroke();
  const headline = legend ? '★ LEGEND LANDED ★'
    : entry.trophy ? '★ TROPHY CATCH ★' : 'LANDED!';
  text(ctx, headline, x + w / 2, y + 48, legend ? 34 : 26,
    legend ? '#cfe0ff' : entry.trophy ? '#ffd23a' : '#8ae8b0', 'center', '700');
  drawFish(ctx, x + w / 2, y + 132, legend ? 280 : 190, 1, sp, now,
    { glow: legend ? '#b9c8ff' : null });
  if (entry.newSpecies) {
    const label = 'NEW SPECIES · ALBUM ' + albumCount(run) + '/7';
    const bw = 26 + label.length * 8.4;
    ctx.fillStyle = 'rgba(16,90,64,0.95)';
    rr(ctx, x + w / 2 - bw / 2, y + 60, bw, 28, 14); ctx.fill();
    ctx.strokeStyle = '#40ffb0'; ctx.lineWidth = 1.8;
    rr(ctx, x + w / 2 - bw / 2, y + 60, bw, 28, 14); ctx.stroke();
    text(ctx, label, x + w / 2, y + 80, 15.5, '#d8ffe9', 'center', '700');
  }
  text(ctx, entry.name + ' — ' + entry.kg.toFixed(1) + ' kg', x + w / 2, y + 186, 27, '#ffffff', 'center', '700');
  const parts = ['+' + entry.coins + ' coins'];
  if (entry.baseCoins && entry.baseCoins !== entry.coins) {
    parts.push('base ' + entry.baseCoins);
    if (entry.combo > 1) parts.push('combo x' + entry.streak + ' (' + entry.combo + 'x)');
    if (entry.storm > 1) parts.push('STORM x2');
  }
  text(ctx, parts.join(' · '), x + w / 2, y + 216, 18, '#ffd98a', 'center', '700');
  text(ctx, 'SPACE to keep fishing', x + w / 2, y + h + 32, 16, '#d8ecfa', 'center');
}

function drawTitle(ctx, run, now) {
  if (run.phase !== 'title') return;
  ctx.fillStyle = 'rgba(4,14,26,0.45)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  text(ctx, 'AURORA ICEHOLE', PANEL_X / 2, 196, 64, '#eaf6ff', 'center', '700');
  text(ctx, 'one night on the frozen lake', PANEL_X / 2, 234, 26, '#8ae8d8', 'center');
  const lines = [
    '17:00 dusk to 07:00 dawn. Three ice holes, seven species,',
    'one legend under the aurora.',
    '',
    'HOLD SPACE to charge a cast — deeper throws reach bigger fish',
    'TAP SPACE to jig · strike when the bobber drowns (!)',
    'HOLD to reel, RELEASE when the fish surges and the line glows red',
    '1 / 2 / 3 switch holes · B gear shop · X recast',
    'Chain catches for COMBO multipliers · fill the 7-species ALBUM',
    '01:00 the AURORA STORM hits: rare fish rise, every catch pays x2',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, PANEL_X / 2, 300 + i * 34, 20, i < 2 ? '#d8ecfa' : '#ffe9a8', 'center');
  });
  const pulse = 0.75 + Math.sin(now * 3) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'press ENTER or click to drill your first hole', PANEL_X / 2, 640, 24, '#ffffff', 'center', '700');
  ctx.globalAlpha = 1;
}

function drawDawn(ctx, run) {
  if (run.phase !== 'dawn') return;
  const grade = gradeNight(run);
  ctx.fillStyle = 'rgba(10,20,36,0.62)';
  ctx.fillRect(0, 0, PANEL_X, VIEW_H);
  text(ctx, 'DAWN — 07:00', 566, 168, 30, '#ffd98a', 'center', '700');
  text(ctx, grade.grade, 566, 300, 150,
    grade.grade === 'S' ? '#ffd23a' : '#bfe9ff', 'center', '700');
  text(ctx, grade.legend ? 'You caught the Moon Sturgeon. The lake will tell this story.'
    : grade.grade === 'S' ? 'A night the whole village will hear about.'
    : grade.grade === 'A' ? 'A fine haul under a fine sky.'
    : grade.grade === 'B' ? 'Honest fishing. The legend swims on.'
    : 'The fish won this round. Tomorrow night, then.',
    566, 356, 21, '#eaf6ff', 'center');
  const rows = [
    ['Fish landed', String(grade.count)],
    ['Species found', grade.kinds + ' / 7'],
    ['Best combo', 'x' + grade.bestStreak],
    ['Catch value', grade.totalValue + ' coins'],
    ['Lines snapped', String(run.stats.snapped)],
    ['Fish escaped', String(run.stats.escaped)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 404 + i * 38;
    text(ctx, label, 406, y, 20, '#9fc4d8');
    text(ctx, value, 726, y, 20, '#ffffff', 'right', '700');
  });
  text(ctx, 'press R for another night', 566, 684, 22, '#ffe9a8', 'center', '700');
}

export function drawGame(ctx, run, ui) {
  const now = ui.now;
  drawSky(ctx, run, now);
  drawIceAndWater(ctx, run, now);
  drawAmbientFish(ctx, run, now);
  drawBaitAndVisitor(ctx, run, now);
  drawHookedFish(ctx, run, now);
  drawAngler(ctx, run, now);
  drawRodAndLine(ctx, run, now);
  // Particles (snow burst on a landing, sparkle on a buy).
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawCatchLogPanel(ctx, run);
  drawHud(ctx, run, now, ui);
  drawShop(ctx, run);
  drawCatchCard(ctx, run, now);
  drawTitle(ctx, run, now);
  drawDawn(ctx, run);
}
