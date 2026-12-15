// A seeded pseudo-random generator (mulberry32): the same seed always gives the same sequence,
// so the same seed always gives the same puzzle. Its own small code, no library.
(function () {
  'use strict';

  const SD = (window.SpotDiff = window.SpotDiff || {});

  /** A generator for `seed` (any integer): next() is in [0, 1), and the helpers draw from it. */
  function createRandom(seed) {
    let a = seed >>> 0;

    function next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    return {
      next,
      /** A whole number from min to max, both included. */
      int(min, max) {
        return min + Math.floor(next() * (max - min + 1));
      },
      /** One item of a non-empty array. */
      pick(items) {
        return items[Math.floor(next() * items.length)];
      },
      /** -1 or 1. */
      sign() {
        return next() < 0.5 ? -1 : 1;
      },
      /** A shuffled copy of an array (Fisher-Yates). */
      shuffle(items) {
        const out = items.slice();
        for (let i = out.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          const tmp = out[i];
          out[i] = out[j];
          out[j] = tmp;
        }
        return out;
      },
    };
  }

  SD.random = Object.freeze({ createRandom });
})();
