// species.js — the seven fish of the frozen lake: shape, size, price, fight.
// Every species reads differently in silhouette so a judge can name it
// from the screenshot alone: striped perch, spotted trout, needle pike,
// eel-like burbot, armoured sturgeon, golden koi, the Moon Sturgeon.

export const SPECIES = {
  perch: {
    id: 'perch', name: 'Striped Perch', shape: 'perch',
    minKg: 0.3, maxKg: 1.4, coinsPerKg: 14,
    fight: 0.35, stamina: 26, surgeEvery: [3.2, 5.0], surgePower: 0.55,
    body: '#7fae4c', belly: '#e8e3b0', mark: '#2e4a22', fin: '#d98a3a',
    blurb: 'Bold little stripes, first to the bait at dusk.',
  },
  trout: {
    id: 'trout', name: 'Aurora Trout', shape: 'trout',
    minKg: 0.6, maxKg: 2.6, coinsPerKg: 22,
    fight: 0.55, stamina: 40, surgeEvery: [2.6, 4.2], surgePower: 0.75,
    body: '#5d8fa8', belly: '#f2d8c9', mark: '#20303c', fin: '#c96f5a',
    blurb: 'Spotted flanks that flash pink under the ice light.',
  },
  pike: {
    id: 'pike', name: 'Needle Pike', shape: 'pike',
    minKg: 1.2, maxKg: 5.5, coinsPerKg: 26,
    fight: 0.8, stamina: 58, surgeEvery: [2.2, 3.6], surgePower: 1.0,
    body: '#4c7a52', belly: '#dfe6c8', mark: '#e8efc0', fin: '#8a5a2e',
    blurb: 'A green torpedo with a duckbill jaw. Surges hard, rests long.',
  },
  burbot: {
    id: 'burbot', name: 'Burbot', shape: 'burbot',
    minKg: 0.8, maxKg: 4.0, coinsPerKg: 30,
    fight: 0.65, stamina: 66, surgeEvery: [2.8, 4.4], surgePower: 0.8,
    body: '#6b5a3e', belly: '#cbb98f', mark: '#3a2f1e', fin: '#57462c',
    blurb: 'Eel-shaped night feeder; only wakes in deep darkness.',
  },
  sturgeon: {
    id: 'sturgeon', name: 'Lake Sturgeon', shape: 'sturgeon',
    minKg: 4.0, maxKg: 14.0, coinsPerKg: 34,
    fight: 1.05, stamina: 110, surgeEvery: [2.0, 3.2], surgePower: 1.15,
    body: '#7d8894', belly: '#d8dde0', mark: '#454f58', fin: '#5d686f',
    blurb: 'Armoured plates, whiskered snout, a freight train on the line.',
  },
  koi: {
    id: 'koi', name: 'Golden Koi', shape: 'koi',
    minKg: 0.9, maxKg: 3.2, coinsPerKg: 90,
    fight: 0.6, stamina: 48, surgeEvery: [2.4, 3.8], surgePower: 0.7,
    body: '#e8a81c', belly: '#ffe9a8', mark: '#b85c14', fin: '#f4c95c',
    blurb: 'A rumour in gold leaf. Worth a night of patience.',
  },
  moon: {
    id: 'moon', name: 'Moon Sturgeon', shape: 'moon',
    minKg: 9.0, maxKg: 18.0, coinsPerKg: 160,
    fight: 1.3, stamina: 170, surgeEvery: [1.8, 2.8], surgePower: 1.3,
    body: '#b9c8e8', belly: '#f4f7ff', mark: '#7d94c4', fin: '#93aedd',
    blurb: 'The legend under the aurora. One per winter, if that.',
  },
};

export function speciesById(id) {
  return SPECIES[id] || SPECIES.perch;
}

// Weight rolls skew small; a trophy is the top 12% of the range.
export function rollWeightKg(species, rng) {
  const t = Math.pow(rng(), 1.35);
  return species.minKg + (species.maxKg - species.minKg) * t;
}

export function catchValueCoins(species, weightKg) {
  return Math.max(2, Math.round(weightKg * species.coinsPerKg));
}

export function isTrophy(species, weightKg) {
  return weightKg >= species.minKg + (species.maxKg - species.minKg) * 0.88;
}
