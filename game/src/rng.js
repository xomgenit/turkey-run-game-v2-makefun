// rng.js — a tiny seeded random source.
//
// Every scattered corn cob, falling knife and patrol wobble in Gobble
// Gauntlet comes from one of these, so a run (and a screenshot pose)
// with the same seed always lays out the same way. The generator is a
// mulberry32: fast, deterministic, and good enough for game scatter.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) {
      return lo + next() * (hi - lo);
    },
    int(lo, hi) {
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
    // Fisher-Yates on a copy, for dealing upgrade choices and the like.
    shuffle(list) {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

// The seed comes from ?seed=N when present (screenshot poses pin it),
// otherwise from the clock so live runs differ.
export function seedFromUrl(search) {
  const params = new URLSearchParams(search || '');
  const raw = params.get('seed');
  if (raw !== null) {
    const n = Number.parseInt(raw, 10);
    if (Number.isFinite(n)) return n >>> 0;
  }
  return (Date.now() % 2147483647) >>> 0;
}
