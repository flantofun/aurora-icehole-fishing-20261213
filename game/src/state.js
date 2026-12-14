// state.js — the rules of one night on the ice. Pure logic, no DOM:
// charge a cast, jig the bait, read the bite, play the tension, land the
// fish, build a combo streak, ride the Aurora Storm, spend the catch at
// the gear shop, face the dawn grade.

import { SPECIES, speciesById, rollWeightKg, catchValueCoins, isTrophy } from './species.js';
import { SPOTS, NIGHT_LENGTH_MIN, phaseAt, clockLabel, pickSpeciesId } from './lake.js';

export { SPOTS, clockLabel };

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const GEAR_SHOP = [
  { id: 'glow', name: 'Glow Lure', price: 45,
    desc: 'Deep fish find the bait. Burbot & sturgeon bite far more.' },
  { id: 'braid', name: 'Braided Line', price: 70,
    desc: 'Tension limit +45%. Surges stop snapping you off.' },
  { id: 'rod', name: 'Long Rod', price: 60,
    desc: 'Casts sink 60% deeper. Reach the Deep Crack floor.' },
  { id: 'mittens', name: 'Warm Mittens', price: 40,
    desc: 'Jigging draws fish twice as fast; reel 25% quicker.' },
  { id: 'lantern', name: 'Aurora Lantern', price: 90,
    desc: 'Golden koi and the Moon Sturgeon grow curious (+rare).' },
  { id: 'chum', name: 'Chum Bucket', price: 25, repeatable: true,
    desc: 'Consumable: next cast starts with fish already circling.' },
];

export function gearStats(owned) {
  return {
    tensionLimit: owned.has('braid') ? 1.45 : 1.0,
    depthScale: owned.has('rod') ? 1.6 : 1.0,
    jigPower: owned.has('mittens') ? 2.0 : 1.0,
    reelSpeed: owned.has('mittens') ? 1.25 : 1.0,
    glowLure: owned.has('glow'),
    rareBoost: owned.has('lantern') ? 2.2 : 1.0,
  };
}

// The Aurora Storm: a 90-minute window inside Aurora Peak (01:00-02:30)
// when the sky erupts, rare fish rise, bites come fast and every landed
// fish pays double. The night's one scheduled spectacle — be on deep
// water with a combo running when it hits.
export const STORM_FROM_MIN = 480; // 01:00
export const STORM_TO_MIN = 570;   // 02:30
export function stormAt(minute) {
  return minute >= STORM_FROM_MIN && minute < STORM_TO_MIN;
}
export function stormMultiplier(minute) { return stormAt(minute) ? 2 : 1; }

// Combo streak: consecutive landed fish multiply the payout. A snap or
// an escape breaks the streak; a missed bite does not.
export function comboMultiplier(streak) {
  return streak >= 5 ? 1.5 : streak >= 3 ? 1.4 : streak >= 2 ? 1.25 : 1;
}

// Species album progress: how many of the seven are in the log.
export function albumCount(run) {
  return new Set(run.catchLog.map((c) => c.speciesId)).size;
}

// Cast power 0..1 maps to bait depth; gear stretches the same throw deeper.
export function castDepth01(power, stats, spot) {
  const reach = (0.18 + power * 0.82) * stats.depthScale;
  const spotNeed = spot.depthM / 14; // deep water needs a real throw
  return Math.max(0.05, Math.min(1, reach / (0.45 + spotNeed)));
}

export function createNight(seed) {
  const rng = makeRng(seed);
  const run = {
    seed, rng,
    phase: 'title', // title | idle | charging | waiting | bite | reeling | caught | dawn
    paused: false, shopOpen: false,
    minute: 0, // minutes since 17:00
    spotIndex: 0,
    coins: 30,
    chum: 0,
    owned: new Set(),
    catchLog: [], // {speciesId, name, kg, coins, trophy, clock}
    totalValue: 0,
    power: 0, powerDir: 1,
    bait: null, // {depth01, x, y, jig, interest, biteIn, nibble}
    hooked: null, // {species, kg, distance, stamina, tension, surge, surgeIn, slack, snap}
    lastCatch: null,
    streak: 0, bestStreak: 0, stormSeen: false,
    message: '', messageT: 0,
    events: [],
    ambient: [],
    stats: { casts: 0, bites: 0, landed: 0, snapped: 0, escaped: 0, jigs: 0 },
  };
  seedAmbientFish(run);
  return run;
}

export function currentSpot(run) { return SPOTS[run.spotIndex]; }
export function currentPhase(run) { return phaseAt(run.minute); }
export function statsOf(run) { return gearStats(run.owned); }

function seedAmbientFish(run) {
  const kinds = ['perch', 'trout', 'pike', 'burbot', 'perch', 'trout', 'sturgeon', 'koi'];
  run.ambient = kinds.map((id, i) => ({
    speciesId: id,
    x: 0.08 + run.rng() * 0.8,
    y: 0.25 + run.rng() * 0.65,
    dir: run.rng() > 0.5 ? 1 : -1,
    speed: 0.012 + run.rng() * 0.02,
    wob: run.rng() * 6.28,
    size: 0.7 + run.rng() * 0.7,
    slot: i,
  }));
}

export function startNight(run) {
  if (run.phase === 'title') {
    run.phase = 'idle';
    say(run, 'Hold SPACE to charge a cast. 1/2/3 choose your ice hole.');
  }
}

export function switchSpot(run, index) {
  if (index < 0 || index >= SPOTS.length || index === run.spotIndex) return false;
  if (run.phase === 'reeling' || run.phase === 'bite') return false;
  run.spotIndex = index;
  run.bait = null;
  if (run.phase === 'waiting' || run.phase === 'charging') run.phase = 'idle';
  run.minute += 6; // trudging through snow takes time
  say(run, SPOTS[index].name + ' — ' + SPOTS[index].hint);
  run.events.push({ type: 'spot', index });
  return true;
}

export function beginCharge(run) {
  if (run.phase !== 'idle' || run.shopOpen || run.paused) return false;
  run.phase = 'charging';
  run.power = 0;
  run.powerDir = 1;
  return true;
}

export function releaseCast(run) {
  if (run.phase !== 'charging') return false;
  const stats = statsOf(run);
  const depth01 = castDepth01(run.power, stats, currentSpot(run));
  const chummed = run.chum > 0;
  if (chummed) run.chum--;
  run.bait = {
    chummed,
    depth01,
    power: run.power,
    jig: 0,
    interest: chummed ? 0.4 : 0,
    biteIn: biteDelaySeconds(run, depth01) * (chummed ? 0.55 : 1),
    nibble: 0,
    age: 0,
  };
  run.phase = 'waiting';
  run.stats.casts++;
  run.events.push({ type: 'cast', power: run.power, depth01 });
  say(run, depth01 > 0.75 ? 'Deep drop. Tap SPACE to jig the bait.'
    : depth01 > 0.4 ? 'Bait sinking. Tap SPACE to jig.'
    : 'Shallow cast. Tap SPACE to jig; X reels in to recast.');
  return true;
}

// How long until something commits: phase, depth, glow and jigging all help.
export function biteDelaySeconds(run, depth01) {
  const phase = currentPhase(run);
  const lively = phase.id === 'dusk' || phase.id === 'aurora' ? 0.75 : 1.0;
  const deepBonus = 1 - depth01 * 0.25;
  const stormRush = stormAt(run.minute) ? 0.55 : 1.0;
  return (5.5 + run.rng() * 6) * lively * deepBonus * stormRush;
}

export function retrieveBait(run) {
  if (run.phase !== 'waiting') return false;
  run.bait = null;
  run.phase = 'idle';
  say(run, 'Reeled in. Hold SPACE for a deeper throw.');
  return true;
}

export function jigBait(run) {
  if (run.phase !== 'waiting' || !run.bait) return false;
  const stats = statsOf(run);
  run.bait.jig = 1;
  run.bait.interest = Math.min(1, run.bait.interest + 0.16 * stats.jigPower);
  run.bait.biteIn = Math.max(0.4, run.bait.biteIn - 0.55 * stats.jigPower);
  run.stats.jigs++;
  run.events.push({ type: 'jig', interest: run.bait.interest });
  return true;
}

// The bite window: strike inside it to hook, outside it to spook the fish.
export const HOOK_WINDOW_SECONDS = 1.0;

export function strikeHook(run) {
  if (run.phase === 'waiting') {
    // Struck at shadows: the watching fish bolts, interest resets.
    if (run.bait) { run.bait.interest = 0; run.bait.biteIn += 3.5; }
    say(run, 'Too eager — you struck at a shadow.');
    run.events.push({ type: 'spook' });
    return false;
  }
  if (run.phase !== 'bite' || !run.bait) return false;
  const species = speciesById(run.bait.speciesId);
  const kg = rollWeightKg(species, run.rng);
  run.hooked = {
    species, kg,
    distance: 0.55 + run.bait.depth01 * 0.45, // 1 = deep below, 0 = at the hole
    stamina: species.stamina * (0.7 + kg / species.maxKg * 0.6),
    staminaMax: species.stamina * (0.7 + kg / species.maxKg * 0.6),
    tension: 0.25,
    surge: 0,
    surgeIn: 1.6 + run.rng() * 1.6,
    slack: 0,
    snap: 0,
  };
  run.phase = 'reeling';
  run.stats.bites++;
  run.events.push({ type: 'hook', speciesId: species.id });
  say(run, 'Hooked! HOLD to reel — release when it surges (line glows red).');
  return true;
}

function loseFish(run, why) {
  const name = run.hooked ? run.hooked.species.name : 'fish';
  const brokeStreak = run.streak;
  run.streak = 0;
  run.hooked = null;
  run.bait = null;
  run.phase = 'idle';
  if (why === 'snap') {
    run.stats.snapped++;
    say(run, 'SNAP! The ' + name + ' took your lure into the dark.');
  } else {
    run.stats.escaped++;
    say(run, 'Slack line — the ' + name + ' shook the hook free.');
  }
  run.events.push({ type: why, brokeStreak });
}

export function landCatch(run) {
  const hooked = run.hooked;
  const baseCoins = catchValueCoins(hooked.species, hooked.kg);
  run.streak++;
  run.bestStreak = Math.max(run.bestStreak, run.streak);
  const combo = comboMultiplier(run.streak);
  const storm = stormMultiplier(run.minute);
  const coins = Math.round(baseCoins * combo * storm);
  const newSpecies = !run.catchLog.some((c) => c.speciesId === hooked.species.id);
  const entry = {
    speciesId: hooked.species.id,
    name: hooked.species.name,
    kg: Math.round(hooked.kg * 10) / 10,
    coins, baseCoins, combo, storm, streak: run.streak, newSpecies,
    trophy: isTrophy(hooked.species, hooked.kg),
    clock: clockLabel(run.minute),
  };
  run.catchLog.push(entry);
  run.totalValue += coins;
  run.coins += coins;
  run.lastCatch = entry;
  run.hooked = null;
  run.bait = null;
  run.phase = 'caught';
  run.stats.landed++;
  run.events.push({ type: 'catch', entry });
  const bonus = (storm > 1 ? ' STORM x2!' : '') + (combo > 1 ? ' COMBO x' + run.streak + '!' : '');
  say(run, entry.name + ' ' + entry.kg.toFixed(1) + ' kg — +' + coins + ' coins!' + bonus);
  return entry;
}

export function dismissCatch(run) {
  if (run.phase !== 'caught') return false;
  run.phase = run.minute >= NIGHT_LENGTH_MIN ? 'dawn' : 'idle';
  return true;
}

// One tension step. Holding reels the fish up but loads the line; a surge
// multiplies the load, so the read is: hold through calm, release on red.
export function tensionStep(run, dt, reelHeld) {
  const h = run.hooked;
  if (!h) return 'none';
  const stats = statsOf(run);
  h.surgeIn -= dt;
  if (h.surgeIn <= 0 && h.surge <= 0) {
    h.surge = 0.9 + run.rng() * 0.7;
    const [lo, hi] = h.species.surgeEvery;
    h.surgeIn = lo + run.rng() * (hi - lo);
    run.events.push({ type: 'surge', speciesId: h.species.id });
  }
  if (h.surge > 0) h.surge -= dt;
  const surging = h.surge > 0;

  if (reelHeld) {
    const load = (0.34 + h.species.fight * 0.30) * (surging ? 1 + h.species.surgePower * 1.5 : 1);
    h.tension += load * dt;
    h.distance -= dt * 0.055 * stats.reelSpeed * (surging ? 0.25 : 1);
    h.stamina -= dt * (surging ? 2.2 : 5.2);
    h.slack = 0;
  } else {
    h.tension -= dt * (surging ? 0.85 : 0.55);
    h.distance += dt * (surging ? 0.045 : 0.008) * h.species.fight;
    h.stamina -= dt * (surging ? 3.4 : 0.7); // a surging fish tires itself
    h.slack += dt;
  }
  h.tension = Math.max(0, h.tension);
  h.distance = Math.min(1, h.distance);

  if (h.tension > stats.tensionLimit) {
    h.snap += dt;
    if (h.snap > 0.45) { loseFish(run, 'snap'); return 'snap'; }
  } else {
    h.snap = Math.max(0, h.snap - dt * 2);
  }
  if (h.slack > 3.2 && h.tension < 0.05) { loseFish(run, 'escape'); return 'escape'; }
  if (h.stamina <= 0 || h.distance <= 0.02) { landCatch(run); return 'landed'; }
  return surging ? 'surging' : 'calm';
}

export function buyGear(run, gearId) {
  const item = GEAR_SHOP.find((g) => g.id === gearId);
  if (!item || (!item.repeatable && run.owned.has(gearId))) return false;
  if (run.coins < item.price) {
    say(run, 'Not enough coins for ' + item.name + ' (' + item.price + ').');
    return false;
  }
  run.coins -= item.price;
  if (item.repeatable) run.chum++;
  else run.owned.add(gearId);
  say(run, item.name + ' fitted. ' + item.desc);
  run.events.push({ type: 'buy', gearId });
  return true;
}

export function gradeNight(run) {
  const count = run.catchLog.length;
  const kinds = new Set(run.catchLog.map((c) => c.speciesId)).size;
  const legend = run.catchLog.some((c) => c.speciesId === 'moon');
  const score = run.totalValue + count * 18 + kinds * 30
    + (run.bestStreak || 0) * 25 + (kinds === 7 ? 250 : 0) + (legend ? 400 : 0);
  const grade = legend || score >= 950 ? 'S'
    : score >= 620 ? 'A'
    : score >= 360 ? 'B'
    : score >= 160 ? 'C' : 'D';
  return { grade, score, count, kinds, legend, totalValue: run.totalValue,
    bestStreak: run.bestStreak || 0 };
}

function say(run, text) {
  run.message = text;
  run.messageT = 4.5;
}

// Advance the night. input: {reelHeld}. Clock: 1 real second = 3 minutes,
// so a full night is about four and a half minutes of fishing.
export function updateNight(run, dt, input = {}) {
  if (run.paused || run.phase === 'title' || run.phase === 'dawn') return;
  if (run.messageT > 0) run.messageT -= dt;
  const wasStorm = stormAt(run.minute);
  if (!run.shopOpen) run.minute += dt * 3;
  if (!wasStorm && stormAt(run.minute) && !run.stormSeen) {
    run.stormSeen = true;
    run.events.push({ type: 'storm' });
    say(run, 'AURORA STORM! Rare fish rising — every catch pays x2 until 02:30!');
  }
  if (run.minute >= NIGHT_LENGTH_MIN && run.phase !== 'reeling' && run.phase !== 'caught') {
    run.minute = NIGHT_LENGTH_MIN;
    run.phase = 'dawn';
    run.events.push({ type: 'dawn', grade: gradeNight(run) });
    return;
  }

  // Ambient fish drift and turn at the glass edges.
  for (const fish of run.ambient) {
    fish.x += fish.dir * fish.speed * dt;
    fish.wob += dt * 2;
    if (fish.x < 0.04) fish.dir = 1;
    if (fish.x > 0.96) fish.dir = -1;
  }

  if (run.phase === 'charging') {
    run.power += run.powerDir * dt * 0.85;
    if (run.power >= 1) { run.power = 1; run.powerDir = -1; }
    if (run.power <= 0) { run.power = 0; run.powerDir = 1; }
  } else if (run.phase === 'waiting' && run.bait) {
    const bait = run.bait;
    bait.age += dt;
    bait.jig = Math.max(0, bait.jig - dt * 2.4);
    bait.interest = Math.min(1, bait.interest + dt * 0.045);
    bait.biteIn -= dt * (0.7 + bait.interest * 0.9);
    // Nibbles telegraph the real bite: bobber dips before the strike.
    bait.nibble = bait.biteIn < 1.6 ? Math.max(0, Math.sin(bait.age * 9)) : 0;
    if (bait.biteIn <= 0) {
      const stats = statsOf(run);
      let speciesId = pickSpeciesId(
        currentSpot(run), currentPhase(run), bait.depth01, stats.glowLure, run.rng);
      // Lantern curiosity, and during the storm rare fish commit freely.
      if ((speciesId === 'koi' || speciesId === 'moon') && !stormAt(run.minute)
        && run.rng() > 1 / stats.rareBoost) {
        speciesId = 'trout';
      }
      bait.speciesId = speciesId;
      bait.window = HOOK_WINDOW_SECONDS;
      run.phase = 'bite';
      run.events.push({ type: 'bite', speciesId });
      say(run, 'BITE! Strike now — SPACE!');
    }
  } else if (run.phase === 'bite' && run.bait) {
    run.bait.window -= dt;
    if (run.bait.window <= 0) {
      run.bait.interest = 0;
      run.bait.biteIn = 4 + run.rng() * 4;
      run.phase = 'waiting';
      say(run, 'Gone. It tasted the hook and left.');
      run.events.push({ type: 'missed' });
    }
  } else if (run.phase === 'reeling') {
    tensionStep(run, dt, !!input.reelHeld);
  }
}

export function restartNight(run) {
  const fresh = createNight(run.seed + 1);
  Object.assign(run, fresh);
  run.phase = 'idle';
  say(run, 'Another night, another hole in the ice. Hold SPACE to cast.');
}
