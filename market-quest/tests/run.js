// Run with: node tests/run.js
// Release gate from the spec (9.6): the six worked-example numbers, cash never negative,
// Risk Guard blocks at 20.01%, expired tickets settle once.
globalThis.window = globalThis;
const path = require('path');
['data/companies.js', 'data/news.js', 'data/lessons.js', 'js/options.js', 'js/market.js', 'js/game.js']
  .forEach((f) => require(path.join(__dirname, '..', f)));
const MQ = globalThis.MQ, G = MQ.game;

let failed = 0, passed = 0;
function eq(name, got, want) {
  const ok = typeof want === 'number' ? Math.abs(got - want) < 1e-9 : got === want;
  if (ok) passed++; else { failed++; console.log('FAIL ' + name + ': got ' + got + ', want ' + want); }
}
function ok(name, cond) { eq(name, !!cond, true); }

// --- 4.4 call example ---
const callCost = MQ.contractValue(MQ.premium('call', 20, 22, 4, 'high'));
eq('call cost $24', callCost, 24);
eq('call week 2 value $12', MQ.contractValue(MQ.premium('call', 20, 22, 2, 'high')), 12);
eq('call expires at $26 pays $40', MQ.contractValue(MQ.premium('call', 26, 22, 0, 'high')), 40);
eq('call expires at $21 pays $0', MQ.contractValue(MQ.premium('call', 21, 22, 0, 'high')), 0);
// --- 4.5 put example ---
const putCost = MQ.contractValue(MQ.premium('put', 40, 38, 3, 'high'));
eq('put cost $36', putCost, 36);
const putAt30 = MQ.contractValue(MQ.premium('put', 30, 38, 0, 'high'));
eq('put pays $80 at $30', putAt30, 80);
eq('flop net -$56', (30 - 40) * 10 + putAt30 - putCost, -56);
eq('hit net +$24', (46 - 40) * 10 + MQ.contractValue(MQ.premium('put', 46, 38, 0, 'high')) - putCost, 24);

// --- strikes / expirations ---
eq('strikes at $20', MQ.strikes(20).join(','), '18,20,22');
eq('strikes at $40', MQ.strikes(40).join(','), '36,40,44');
eq('expirations wk 12 left', MQ.expirations(12).join(','), '2,4,6');
eq('expirations 3 left', MQ.expirations(3).join(','), '2');
eq('expirations 1 left', MQ.expirations(1).join(','), '1');

// --- Risk Guard ---
ok('risk guard blocks at 20.01%', G.riskGuardBlocks(0, 200.10, 1000));
ok('risk guard allows 20.00%', !G.riskGuardBlocks(0, 200, 1000));
ok('risk guard counts tickets already held', G.riskGuardBlocks(150, 60, 1000));

// --- seeded market is repeatable ---
const p1 = MQ.buildSeason(123, window.MQ_COMPANIES, window.MQ_NEWS, 12);
const p2 = MQ.buildSeason(123, window.MQ_COMPANIES, window.MQ_NEWS, 12);
eq('same seed, same season', JSON.stringify(p1), JSON.stringify(p2));
ok('different seed, different season', JSON.stringify(p1) !== JSON.stringify(MQ.buildSeason(124, window.MQ_COMPANIES, window.MQ_NEWS, 12)));
ok('every week has 1 or 2 news cards', p1.every((w) => w.news.length >= 1 && w.news.length <= 2));
ok('60+ news cards', window.MQ_NEWS.length >= 60);

// --- cash can never go negative ---
let s = G.newState(123); G.jumpToLevel(s, 8); s.riskGuard = false;
ok('cannot overspend on shares', !G.buyShares(s, 'KICK', 13, '').ok);
ok('can buy what cash covers', G.buyShares(s, 'KICK', 12, '').ok);
ok('cash >= 0 after buy', s.cash >= 0);
ok('cannot sell more than owned', !G.sellShares(s, 'KICK', 13, '').ok);
ok('cannot save more than cash', !G.piggyAdd(s, s.cash + 0.01).ok);
ok('cannot take more than piggy', !G.piggyTake(s, 1).ok);
ok('cannot buy a ticket you cannot afford', !G.buyOption(s, 'KICK', 'call', 36, 6, '').ok);
// Random play across many seeds: cash, piggy and prices stay sane.
let bad = 0;
for (let seed = 1; seed <= 60; seed++) {
  const rng = MQ.mulberry32(seed);
  const st = G.newState(seed); G.jumpToLevel(st, 8); st.riskGuard = rng() < 0.5;
  while (st.season.week <= 12) {
    for (let i = 0; i < 6; i++) {
      const c = window.MQ_COMPANIES[Math.floor(rng() * 5)], t = c.ticker, a = rng();
      if (a < 0.3) G.buyShares(st, t, 1 + Math.floor(rng() * 20), 'test');
      else if (a < 0.45) G.sellShares(st, t, 1 + Math.floor(rng() * 20), '');
      else if (a < 0.6) G.piggyAdd(st, Math.floor(rng() * 300));
      else if (a < 0.7) G.piggyTake(st, Math.floor(rng() * 300));
      else if (a < 0.9) {
        const ks = MQ.strikes(st.prices[t]), ws = MQ.expirations(G.weeksRemaining(st));
        G.buyOption(st, t, rng() < 0.5 ? 'call' : 'put', ks[Math.floor(rng() * ks.length)], ws[Math.floor(rng() * ws.length)], '');
      } else if (st.options.length) G.sellOption(st, st.options[0].id);
      if (st.cash < 0 || st.piggy < 0) bad++;
    }
    G.ringBell(st);
    if (st.cash < 0 || st.piggy < 0 || Object.values(st.prices).some((p) => !(p >= 1))) bad++;
  }
  const sum = G.endSeason(st);
  if (st.cash < 0 || sum.growth < 0 || sum.growth > 50 || st.options.length) bad++;
}
eq('random play never breaks the money rules', bad, 0);

// --- Risk Guard inside buyOption ---
s = G.newState(123); G.jumpToLevel(s, 5);
ok('first small call is allowed', G.buyOption(s, 'BOTS', 'call', 22, 4, 'test').ok);
let r, n = 0;
do { r = G.buyOption(s, 'KICK', 'call', 40, 6, ''); n++; } while (r.ok && n < 20);
ok('risk guard eventually blocks', r.blocked === true);
ok('options stay at or under 20%', G.optionsPct(s) <= 0.2 + 1e-9);
ok('puts locked in level 5', !G.buyOption(s, 'BOTS', 'put', 20, 2, '').ok);

// --- expired tickets settle once ---
s = G.newState(123); G.jumpToLevel(s, 5);
G.buyOption(s, 'BOTS', 'call', 18, 2, 'settle test');
const id = s.options[0].id;
G.ringBell(s);
eq('ticket still open after week 1', s.options.length, 1);
const cashBefore = s.cash;
const rep = G.ringBell(s);
eq('ticket removed at expiration', s.options.length, 0);
eq('settled exactly once', rep.settled.length, 1);
eq('cash got intrinsic x 10', s.cash, MQ.r2(cashBefore + Math.max(0, s.prices.BOTS - 18) * 10));
const cashAfter = s.cash;
const rep3 = G.ringBell(s);
eq('no second payout', rep3.settled.length, 0);
eq('cash unchanged next week', s.cash, cashAfter);
ok('journal has the result', typeof s.journal.find((j) => j.id === id).result === 'number');
ok('level 5 goal met after the call closed', G.goalMet(s));

// --- fees, piggy, scoring ---
s = G.newState(5); G.jumpToLevel(s, 3);
G.buyShares(s, 'LEMN', 10, '');
eq('no fee before level 4', s.cash, 380);
G.jumpToLevel(s, 4);
G.buyShares(s, 'LEMN', 10, '');
eq('$1 fee from level 4', s.cash, 259);
s = G.newState(5); G.jumpToLevel(s, 1);
G.piggyAdd(s, 400); G.ringBell(s);
eq('piggy pays 0.25% a week', s.piggy, 401);
ok('level 1 ready after saving + 1 week', G.levelReady(s));
s = G.newState(5); G.jumpToLevel(s, 8);
while (s.season.week <= 12) G.ringBell(s);
const sum = G.endSeason(s);
eq('doing nothing keeps $500', sum.final, 500);
eq('no growth points for $500', sum.growth, 0);
eq('piggy-only comparison', sum.piggyOnly, MQ.r2(500 * Math.pow(1.0025, 12)));
eq('endSeason is safe to call twice', G.endSeason(s), sum);
eq('ranks', [0, 50, 150, 300, 500].map(G.rankFor).join(','), 'Rookie,Saver,Investor,Strategist,Market Master');
G.startSeason(s);
eq('new season restarts at $500', s.cash, 500);
eq('past seasons kept', s.pastSeasons.length, 1);

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
