// Seeded randomness: mulberry32 generator and Fisher-Yates shuffle
(function () {
  function mulberry32(seed) {
    var a = (seed >>> 0) || 7;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rng) {
    var out = list.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function pick(list, rng) {
    return list[Math.floor(rng() * list.length)];
  }

  NL.random = { mulberry32: mulberry32, shuffle: shuffle, pick: pick };
})();
