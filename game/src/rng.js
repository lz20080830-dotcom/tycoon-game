// rng.js — a small seeded random generator.
// The whole game draws from one generator whose state is a single
// integer kept inside the game state, so a run is fully reproducible
// from its seed: same seed, same weather, same crowds, same sales.

// mulberry-style step: advance the state and return a float in [0, 1).
export function nextFloat(rng) {
  rng.s = (rng.s + 0x6d2b79f5) | 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function makeRng(seed) {
  return { s: seed | 0 };
}

// Integer in [lo, hi], both ends included.
export function nextInt(rng, lo, hi) {
  return lo + Math.floor(nextFloat(rng) * (hi - lo + 1));
}

// True with probability p.
export function chance(rng, p) {
  return nextFloat(rng) < p;
}

// One key of a weights table ({ name: weight }), chosen by weight.
export function pickWeighted(rng, weights) {
  let total = 0;
  for (const key in weights) total += weights[key];
  if (total <= 0) return null;
  let roll = nextFloat(rng) * total;
  for (const key in weights) {
    roll -= weights[key];
    if (roll <= 0) return key;
  }
  return null;
}
