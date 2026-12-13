// lake.js — three ice holes, four watches of the night, and who bites when.
// Spot choice and clock phase reshape the species table, so where and when
// you fish matters as much as how you play the line.

export const SPOTS = [
  {
    id: 'shallows', name: 'Reed Shallows', key: '1',
    depthM: 3, floorY: 0.62, scenery: 'reeds',
    hint: 'Shallow reeds. Perch and trout, eager at dusk.',
    table: { perch: 46, trout: 34, pike: 10, burbot: 2, sturgeon: 0, koi: 6, moon: 0 },
  },
  {
    id: 'pine', name: 'Sunken Pine', key: '2',
    depthM: 7, floorY: 0.82, scenery: 'pine',
    hint: 'A drowned pine holds pike and burbot in its branches.',
    table: { perch: 14, trout: 20, pike: 34, burbot: 22, sturgeon: 4, koi: 5, moon: 0 },
  },
  {
    id: 'crack', name: 'Deep Crack', key: '3',
    depthM: 14, floorY: 0.97, scenery: 'crack',
    hint: 'Black water under a glowing crack. Sturgeon country.',
    table: { perch: 4, trout: 8, pike: 14, burbot: 20, sturgeon: 36, koi: 8, moon: 2 },
  },
];

// The night runs 17:00 dusk to 07:00 dawn (840 minutes).
export const NIGHT_START_MIN = 17 * 60;
export const NIGHT_LENGTH_MIN = 14 * 60;

export const PHASES = [
  { id: 'dusk', name: 'Dusk', from: 0, aurora: 0.25, sky: 0.0,
    activity: { perch: 1.6, trout: 1.5, pike: 1.0, burbot: 0.25, sturgeon: 0.6, koi: 1.0, moon: 0 } },
  { id: 'deep', name: 'Deep Night', from: 180, aurora: 0.55, sky: 0.55,
    activity: { perch: 0.7, trout: 0.9, pike: 1.1, burbot: 1.8, sturgeon: 1.1, koi: 0.8, moon: 0.2 } },
  { id: 'aurora', name: 'Aurora Peak', from: 420, aurora: 1.0, sky: 1.0,
    activity: { perch: 0.8, trout: 1.2, pike: 1.2, burbot: 1.4, sturgeon: 1.4, koi: 1.8, moon: 3.2 } },
  { id: 'predawn', name: 'Pre-Dawn', from: 660, aurora: 0.4, sky: 0.35,
    activity: { perch: 1.3, trout: 1.4, pike: 1.2, burbot: 0.7, sturgeon: 0.9, koi: 1.1, moon: 0.3 } },
];

export function phaseAt(nightMinute) {
  let current = PHASES[0];
  for (const phase of PHASES) {
    if (nightMinute >= phase.from) current = phase;
  }
  return current;
}

export function clockLabel(nightMinute) {
  const total = (NIGHT_START_MIN + Math.floor(nightMinute)) % (24 * 60);
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return hh + ':' + mm;
}

// Weighted pick from spot table x phase activity. Depth and glow lure
// tilt the table toward deep fish; shallow casts cannot reach sturgeon.
export function speciesWeights(spot, phase, depth01, hasGlowLure) {
  const weights = {};
  for (const [id, base] of Object.entries(spot.table)) {
    let w = base * (phase.activity[id] ?? 1);
    const deepFish = id === 'sturgeon' || id === 'moon' || id === 'burbot';
    if (deepFish) w *= 0.25 + depth01 * 1.5;
    if (deepFish && hasGlowLure) w *= 1.7;
    if (id === 'moon' && phase.id !== 'aurora') w *= 0.15;
    weights[id] = w;
  }
  return weights;
}

export function pickSpeciesId(spot, phase, depth01, hasGlowLure, rng) {
  const weights = speciesWeights(spot, phase, depth01, hasGlowLure);
  let total = 0;
  for (const w of Object.values(weights)) total += w;
  let roll = rng() * total;
  for (const [id, w] of Object.entries(weights)) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return 'perch';
}
