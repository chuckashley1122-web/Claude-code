// Price engine (spec section 9.4). Seeded, so the same seed always plays the same season.
(function (root) {
  'use strict';
  const MQ = root.MQ = root.MQ || {};
  const VOL = {
    low: { drift: 0.003, sigma: 0.02 },
    lowmed: { drift: 0.0035, sigma: 0.03 },
    med: { drift: 0.004, sigma: 0.04 },
    high: { drift: 0.005, sigma: 0.07 }
  };
  const SHRUG_CHANCE = 0.2;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gaussian(rng) {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  // Builds every week of a season up front: which news cards flip, and each company's return.
  // return = drift + sigma x gaussian + newsImpact + seasonal
  function buildSeason(seed, companies, news, weeks) {
    const rng = mulberry32(seed >>> 0);
    const deck = news.slice();
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    let di = 0;
    const out = [];
    for (let w = 1; w <= weeks; w++) {
      const want = rng() < 0.5 ? 1 : 2;
      const cards = [];
      while (cards.length < want && di < deck.length) {
        const c = deck[di++];
        if (cards.some((x) => x.card.t === c.t)) continue;
        let impact = (c.min + rng() * (c.max - c.min)) / 100;
        let shrug = null;
        if (rng() < SHRUG_CHANCE) { // the market "shrugs": impact halved or flipped
          shrug = rng() < 0.5 ? 'half' : 'flip';
          impact = shrug === 'half' ? impact / 2 : -impact / 2;
        }
        cards.push({ card: c, impact, shrug });
      }
      const returns = {}, seasonal = {};
      companies.forEach((c) => {
        const v = VOL[c.vol];
        let r = v.drift + v.sigma * gaussian(rng);
        cards.forEach((n) => { if (n.card.t === c.ticker) r += n.impact; });
        if (c.seasonal && c.seasonal.weeks.includes(w)) { r += c.seasonal.bonus; seasonal[c.ticker] = true; }
        returns[c.ticker] = Math.max(-0.6, r);
      });
      out.push({ week: w, news: cards, returns, seasonal });
    }
    return out;
  }

  Object.assign(MQ, { VOL, mulberry32, gaussian, buildSeason });
})(typeof window !== 'undefined' ? window : globalThis);
