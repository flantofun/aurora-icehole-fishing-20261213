// screenshot-poses.js — deterministic poses for the hand-in screenshots.
// Each pose is a real game state (real log, real hooked fish, real shop)
// arranged at the moment that shows the game best.

import { speciesById } from './species.js';

function logFish(run, speciesId, kg, coins, clock, trophy = false, extra = {}) {
  const entry = {
    speciesId, name: speciesById(speciesId).name, kg, coins, trophy, clock,
    baseCoins: coins, combo: 1, storm: 1, streak: 1, newSpecies: false, ...extra,
  };
  run.catchLog.push(entry);
  run.totalValue += coins;
  return entry;
}

function ambientLayout(run, layout) {
  layout.forEach(([speciesId, x, y, dir, size], i) => {
    if (run.ambient[i]) {
      Object.assign(run.ambient[i], { speciesId, x, y, dir, size });
    }
  });
}

export function applyShotPose(run, shot) {
  run.phase = 'idle';
  run.messageT = 0;
  if (shot === 'cover') {
    // The moment the whole night builds to: Aurora Storm over the Deep
    // Crack, combo x5 running, and the Moon Sturgeon just landed —
    // legend celebration, storm x2 + combo x2 payout, album 6/7.
    run.minute = 510; // 01:30, inside the storm window
    run.spotIndex = 2;
    run.owned = new Set(['glow', 'braid', 'lantern']);
    run.coins = 6136;
    run.streak = 5;
    run.bestStreak = 5;
    run.stormSeen = true;
    logFish(run, 'perch', 0.9, 13, '17:42');
    logFish(run, 'trout', 1.8, 40, '18:37');
    logFish(run, 'pike', 3.4, 88, '21:15');
    logFish(run, 'burbot', 2.6, 98, '23:48', false, { baseCoins: 78, combo: 1.25, streak: 2 });
    logFish(run, 'koi', 2.1, 265, '00:56', false, { baseCoins: 189, combo: 1.4, streak: 3 });
    // base 12.4kg x 160 = 1984; combo x5 pays 1.5x, storm pays 2x -> 5952.
    const moon = logFish(run, 'moon', 12.4, 5952, '01:30', true,
      { baseCoins: 1984, combo: 1.5, storm: 2, streak: 5, newSpecies: true });
    run.lastCatch = moon;
    run.phase = 'caught';
    run.message = '';
    run.messageT = 0;
    ambientLayout(run, [
      ['trout', 0.16, 0.30, 1, 0.9], ['perch', 0.30, 0.52, -1, 0.85],
      ['burbot', 0.78, 0.72, -1, 1.0], ['pike', 0.86, 0.34, -1, 0.9],
      ['koi', 0.12, 0.78, 1, 0.8], ['trout', 0.66, 0.16, 1, 0.75],
      ['sturgeon', 0.52, 0.88, 1, 0.95], ['burbot', 0.24, 0.66, 1, 0.9],
    ]);
    return 'Aurora Storm, combo x5 — the legend is on the ice.';
  }
  if (shot === 'dusk') {
    // Dusk in the Reed Shallows, first real fight: an Aurora Trout
    // surging on a red line, tension bar screaming, combo x2 at stake.
    run.minute = 42; // 17:42
    run.spotIndex = 0;
    run.coins = 43;
    run.streak = 2;
    run.bestStreak = 2;
    logFish(run, 'perch', 0.7, 10, '17:19');
    logFish(run, 'perch', 1.1, 19, '17:31', false, { baseCoins: 15, combo: 1.25, streak: 2 });
    const species = speciesById('trout');
    run.hooked = {
      species, kg: 2.2, distance: 0.48,
      stamina: 24, staminaMax: 44, tension: 0.86,
      surge: 1.0, surgeIn: 2.2, slack: 0, snap: 0,
    };
    run.bait = { depth01: 0.45, power: 0.55, jig: 0, interest: 1, biteIn: 0, nibble: 0, age: 6 };
    run.phase = 'reeling';
    run.message = 'Aurora Trout surging — release, then reel it home!';
    run.messageT = 99;
    ambientLayout(run, [
      ['perch', 0.18, 0.36, 1, 0.9], ['perch', 0.34, 0.58, -1, 0.8],
      ['trout', 0.82, 0.30, -1, 0.95], ['pike', 0.88, 0.66, -1, 0.85],
      ['koi', 0.14, 0.80, 1, 0.75], ['trout', 0.62, 0.14, 1, 0.7],
      ['perch', 0.56, 0.84, 1, 0.75], ['burbot', 0.26, 0.70, 1, 0.8],
    ]);
    return 'Dusk fight in the Reed Shallows.';
  }
  if (shot === 'shop') {
    // Deep night at the Sunken Pine: shop open over living water,
    // line still down, four fish logged, glow lure already fitted.
    run.minute = 310; // 22:10
    run.spotIndex = 1;
    run.owned = new Set(['glow']);
    run.coins = 128;
    run.streak = 3;
    run.bestStreak = 3;
    logFish(run, 'trout', 2.2, 48, '18:04');
    logFish(run, 'pike', 4.1, 107, '19:52');
    logFish(run, 'burbot', 3.0, 90, '21:20');
    logFish(run, 'perch', 1.2, 17, '21:47');
    run.bait = { depth01: 0.72, power: 0.8, jig: 0.2, interest: 0.55, biteIn: 3, nibble: 0, age: 4 };
    run.phase = 'waiting';
    run.shopOpen = true;
    ambientLayout(run, [
      ['pike', 0.16, 0.40, 1, 0.95], ['burbot', 0.30, 0.74, -1, 1.0],
      ['trout', 0.84, 0.26, -1, 0.9], ['perch', 0.88, 0.58, -1, 0.85],
      ['sturgeon', 0.18, 0.86, 1, 0.8], ['trout', 0.66, 0.16, 1, 0.7],
      ['perch', 0.54, 0.88, 1, 0.75], ['koi', 0.78, 0.82, -1, 0.8],
    ]);
    return 'Spending the catch at the tackle sled.';
  }
  if (shot === 'dawn') {
    // Dawn grade after a legendary night: Moon Sturgeon in the log.
    run.minute = 840;
    run.spotIndex = 2;
    run.owned = new Set(['glow', 'braid', 'rod', 'lantern']);
    run.coins = 212;
    logFish(run, 'perch', 1.0, 14, '17:36');
    logFish(run, 'trout', 2.4, 53, '18:51');
    logFish(run, 'pike', 4.8, 125, '20:44', true);
    logFish(run, 'burbot', 3.5, 105, '23:12');
    logFish(run, 'sturgeon', 11.2, 381, '01:08');
    logFish(run, 'koi', 2.7, 243, '02:37');
    logFish(run, 'moon', 14.6, 2336, '03:21', true);
    run.stats = { casts: 21, bites: 12, landed: 7, snapped: 1, escaped: 2, jigs: 34 };
    run.streak = 0;
    run.bestStreak = 5;
    run.phase = 'dawn';
    ambientLayout(run, [
      ['trout', 0.16, 0.32, 1, 0.9], ['perch', 0.32, 0.54, -1, 0.85],
      ['burbot', 0.78, 0.72, -1, 1.0], ['pike', 0.86, 0.36, -1, 0.9],
      ['koi', 0.12, 0.80, 1, 0.8], ['sturgeon', 0.64, 0.82, 1, 0.85],
      ['perch', 0.52, 0.18, 1, 0.75], ['trout', 0.26, 0.68, 1, 0.8],
    ]);
    return 'Dawn, and the legend is in the log.';
  }
  return '';
}
