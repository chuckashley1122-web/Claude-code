// Game state, weekly loop and rules. No DOM in here so it can be unit tested in Node.
(function (root) {
  'use strict';
  const MQ = root.MQ = root.MQ || {};
  const r2 = MQ.r2;

  const CONFIG = {
    SAVE_KEY: 'mq_save_v1',
    START_CASH: 500,
    WEEKS: 12,
    PIGGY_RATE: 0.0025,      // 0.25% per week
    FEE: 1, FEE_LEVEL: 4,    // $1 per trade from Level 4
    RISK_GUARD_MAX: 0.20,    // options at most 20% of total value
    LOW_VALUE: 100,
    // Section 5: the outside trade-journal step. OFF until the [CONFIRM] items in the spec are
    // checked with a real login. While off, the in-game Journal review is used (spec 5.5).
    TMO_ENABLED: false,
    TMO_URL: 'https://trackmyoptions.com/dashboard'
  };
  const MIN_WEEKS = { 1: 1, 2: 2, 3: 1, 4: 3, 5: 2, 6: 1, 7: 2 };
  const RANKS = [['Rookie', 0], ['Saver', 50], ['Investor', 150], ['Strategist', 300], ['Market Master', 500]];
  const HABITS = ['div', 'opt', 'cash', 'journal', 'predict'];

  const cos = () => root.MQ_COMPANIES;
  const co = (t) => cos().find((c) => c.ticker === t);
  const pad = (n) => String(n).padStart(2, '0');
  const newSeed = () => Math.floor(Math.random() * 90000) + 10000;
  const rankFor = (xp) => RANKS.filter((r) => xp >= r[1]).pop()[0];

  // ---------- state ----------
  function freshSeason(s) {
    s.cash = CONFIG.START_CASH; s.piggy = 0;
    s.holdings = {}; s.basis = {}; s.options = [];
    s.prices = {}; s.priceHist = {};
    cos().forEach((c) => { s.prices[c.ticker] = c.start; s.priceHist[c.ticker] = [c.start]; });
    s.history = [{ week: 0, netWorth: CONFIG.START_CASH }];
    s.stars = 0;
    s.habits = { div: 0, opt: 0, cash: 0, journal: 0, predict: 0 };
    s.moves = { best: null, worst: null };
    s.weekTrades = []; s.prediction = null; s.seasonClosed = false; s.lastReport = null;
  }
  function newState(seed) {
    const s = {
      player: { nickname: '', avatar: 0, xp: 0, rank: 'Rookie' },
      season: { number: 1, week: 1, seed: seed || newSeed(), level: 0, freePlay: false },
      journal: [], badges: [], tmoReviewed: [],
      lvl: { weeks: 0, flags: {} }, seq: {}, streaks: { piggy: 0, predict: 0 },
      pastSeasons: [], tutorialDone: false, lessonSeen: {}, riskGuard: true,
      pendingPro: null, forceSeasonEnd: false, newsSeen: '', newBadges: [], fixedSeed: !!seed
    };
    freshSeason(s);
    return s;
  }

  const planCache = {};
  function plan(s) {
    const k = s.season.seed;
    return planCache[k] || (planCache[k] = MQ.buildSeason(k, cos(), root.MQ_NEWS, CONFIG.WEEKS));
  }
  const weekPlan = (s) => plan(s)[Math.min(s.season.week, CONFIG.WEEKS) - 1];

  // ---------- values ----------
  const optionValue = (s, o) => MQ.ticketValue(o, s.prices[o.ticker], co(o.ticker).vol);
  const optionsValue = (s) => r2(s.options.reduce((a, o) => a + optionValue(s, o), 0));
  const sharesValue = (s) => r2(Object.keys(s.holdings).reduce((a, t) => a + s.holdings[t] * s.prices[t], 0));
  const netWorth = (s) => r2(s.cash + s.piggy + sharesValue(s) + optionsValue(s));
  const optionsPct = (s) => { const n = netWorth(s); return n > 0 ? optionsValue(s) / n : 0; };
  const fee = (s) => (s.season.level >= CONFIG.FEE_LEVEL ? CONFIG.FEE : 0);
  const ownedCount = (s) => Object.keys(s.holdings).filter((t) => s.holdings[t] > 0).length;

  // ---------- unlocks ----------
  function canTrade(s, t) {
    const l = s.season.level;
    if (l >= 3) return true;
    if (l === 2) return t === 'LEMN' || t === 'BIKE';
    return false;
  }
  const piggyOpen = (s) => s.season.level >= 1;
  const callsOpen = (s) => s.season.level >= 5;
  const putsOpen = (s) => s.season.level >= 6;
  const newsOpen = (s) => s.season.level >= 4;
  const riskGuardOn = (s) => (s.season.level >= 8 ? s.riskGuard !== false : s.season.level >= 5);
  // True when buying a ticket costing `cost` would push options past 20% of total value.
  function riskGuardBlocks(currentOptionsValue, cost, totalValue) {
    if (totalValue <= 0) return true;
    return (currentOptionsValue + cost) / totalValue > CONFIG.RISK_GUARD_MAX + 1e-9;
  }

  // ---------- journal + badges ----------
  function addBadge(s, k) {
    if (!s.badges.includes(k)) { s.badges.push(k); s.newBadges.push(k); }
  }
  function log(s, e) {
    const l = s.season.level;
    s.seq[l] = (s.seq[l] || 0) + 1;
    const entry = Object.assign({
      id: 'MQ-' + pad(l) + '-' + pad(s.seq[l]), season: s.season.number, week: s.season.week, level: l,
      reason: '', result: null
    }, e);
    entry.reason = String(entry.reason || '').trim().slice(0, 80);
    s.journal.push(entry);
    s.weekTrades.push(entry.id);
    return entry;
  }
  const entryById = (s, id) => s.journal.find((j) => j.id === id && j.season === s.season.number) || s.journal.find((j) => j.id === id);
  function afterHoldingsChange(s) {
    if (ownedCount(s) >= 3) { addBadge(s, 'basket'); s.lvl.flags.own3 = true; }
  }

  // ---------- trades ----------
  const fail = (msg, extra) => Object.assign({ ok: false, msg }, extra || {});

  function buyShares(s, t, qty, reason, opts) {
    qty = Math.floor(Number(qty));
    if (!(qty > 0)) return fail('Pick at least 1 share.');
    if (!(opts && opts.tutorial) && !canTrade(s, t)) return fail('This company is still locked.');
    const cost = r2(s.prices[t] * qty), f = fee(s);
    if (cost + f > s.cash + 1e-9) return fail('Not enough cash for that.');
    s.cash = r2(s.cash - cost - f);
    s.holdings[t] = (s.holdings[t] || 0) + qty;
    s.basis[t] = r2((s.basis[t] || 0) + cost);
    const e = log(s, { kind: 'buy', ticker: t, qty, price: s.prices[t], text: 'Bought ' + qty + ' ' + t + ' at $' + s.prices[t].toFixed(2), reason });
    addBadge(s, 'first_share');
    afterHoldingsChange(s);
    return { ok: true, entry: e, cost, fee: f };
  }

  function sellShares(s, t, qty, reason) {
    qty = Math.floor(Number(qty));
    const have = s.holdings[t] || 0;
    if (!(qty > 0)) return fail('Pick at least 1 share.');
    if (qty > have) return fail('You only own ' + have + ' shares.');
    if (!canTrade(s, t)) return fail('This company is still locked.');
    const got = r2(s.prices[t] * qty), f = fee(s);
    if (s.cash + got - f < -1e-9) return fail('The fee is more than this sale.');
    const costPart = r2((s.basis[t] || 0) * qty / have);
    s.cash = r2(s.cash + got - f);
    s.holdings[t] = have - qty;
    s.basis[t] = r2((s.basis[t] || 0) - costPart);
    if (s.holdings[t] === 0) { delete s.holdings[t]; delete s.basis[t]; }
    const e = log(s, { kind: 'sell', ticker: t, qty, price: s.prices[t], text: 'Sold ' + qty + ' ' + t + ' at $' + s.prices[t].toFixed(2), reason, result: r2(got - costPart) });
    return { ok: true, entry: e, got, fee: f };
  }

  function piggyAdd(s, amt) {
    amt = r2(Number(amt));
    if (!piggyOpen(s)) return fail('The Piggy Bank opens in Level 1.');
    if (!(amt > 0)) return fail('Pick an amount.');
    if (amt > s.cash + 1e-9) return fail('Not enough cash for that.');
    s.cash = r2(s.cash - amt); s.piggy = r2(s.piggy + amt);
    s.lvl.flags.saved = true;
    return { ok: true };
  }
  function piggyTake(s, amt) {
    amt = r2(Number(amt));
    if (!(amt > 0)) return fail('Pick an amount.');
    if (amt > s.piggy + 1e-9) return fail('The Piggy Bank does not have that much.');
    s.piggy = r2(s.piggy - amt); s.cash = r2(s.cash + amt);
    return { ok: true };
  }

  const weeksRemaining = (s) => CONFIG.WEEKS - s.season.week + 1;

  // Price a ticket without buying it (used by the Options Shop preview).
  function quote(s, t, type, strike, weeks) {
    const c = co(t), price = s.prices[t];
    const intrinsic = r2(MQ.intrinsic(type, price, strike));
    const time = r2(MQ.timeValue(price, weeks, c.vol));
    const perShare = MQ.premium(type, price, strike, weeks, c.vol);
    const cost = MQ.contractValue(perShare);
    const f = fee(s), total = netWorth(s) - f;
    const pctAfter = total > 0 ? (optionsValue(s) + cost) / total : 1;
    return { price, intrinsic, time, perShare, cost, fee: f, pctAfter, blocked: riskGuardOn(s) && riskGuardBlocks(optionsValue(s), cost, total) };
  }

  function buyOption(s, t, type, strike, weeks, reason) {
    if (type === 'call' ? !callsOpen(s) : !putsOpen(s)) return fail('That ticket is still locked.');
    if (!MQ.expirations(weeksRemaining(s)).includes(weeks)) return fail('Pick how many weeks.');
    const q = quote(s, t, type, strike, weeks);
    if (!(q.cost > 0)) return fail('That ticket has no price.');
    if (q.cost + q.fee > s.cash + 1e-9) return fail('Not enough cash for that ticket.');
    if (q.blocked) return fail('Risk Guard blocked this trade.', { blocked: true, pct: q.pctAfter });
    s.cash = r2(s.cash - q.cost - q.fee);
    const expWeek = s.season.week + weeks - 1;
    const e = log(s, {
      kind: type, ticker: t, strike, expWeek, paid: q.cost, reason,
      text: 'Bought a ' + t + ' $' + strike + ' ' + type + ', ' + weeks + ' weeks, for $' + q.cost.toFixed(2)
    });
    s.options.push({ id: e.id, ticker: t, type, strike, weeksLeft: weeks, weeks, qty: 1, paid: q.cost, expWeek });
    if (type === 'call') addBadge(s, 'ticket_taker');
    if (type === 'put') { s.lvl.flags.putBought = true; if ((s.holdings[t] || 0) > 0) addBadge(s, 'umbrella'); }
    return { ok: true, entry: e, cost: q.cost, fee: q.fee };
  }

  function closeTicket(s, o, value, how) {
    const e = entryById(s, o.id);
    if (e) { e.result = r2(value - o.paid); e.closed = how; e.closedWeek = s.season.week; }
    if (o.type === 'call') s.lvl.flags.callClosed = true;
    s.optionClosed = true;
  }

  // Sell a ticket back at its current value, any week.
  function sellOption(s, id) {
    const i = s.options.findIndex((o) => o.id === id);
    if (i < 0) return fail('That ticket is gone.');
    const o = s.options[i], v = optionValue(s, o), f = fee(s);
    if (s.cash + v - f < -1e-9) return fail('The fee is more than this ticket is worth.');
    s.cash = r2(s.cash + v - f);
    s.options.splice(i, 1);
    closeTicket(s, o, v, 'Sold back');
    if (v > 0) addBadge(s, 'ice_survivor');
    return { ok: true, value: v, fee: f, result: r2(v - o.paid) };
  }

  function setPrediction(s, dir) {
    const wk = weekPlan(s);
    if (!wk.news.length || s.prediction) return;
    s.prediction = { ticker: wk.news[0].card.t, dir };
  }

  // ---------- the weekly loop ----------
  function ringBell(s) {
    if (s.season.week > CONFIG.WEEKS) return null;
    const wk = weekPlan(s), week = s.season.week, start = netWorth(s);
    const lines = [], market = [], settled = [];
    const before = {};
    s.options.forEach((o) => { before[o.id] = optionValue(s, o); });

    const interest = r2(s.piggy * CONFIG.PIGGY_RATE);
    s.piggy = r2(s.piggy + interest);

    cos().forEach((c) => {
      const t = c.ticker, old = s.prices[t];
      const nu = Math.max(1, r2(old * (1 + wk.returns[t])));
      s.prices[t] = nu; s.priceHist[t].push(nu);
      const pct = (nu - old) / old;
      const n = wk.news.find((x) => x.card.t === t);
      let why;
      if (n && n.shrug === 'flip') why = 'the market shrugged at the ' + n.card.why;
      else if (n && (pct > 0) === (n.impact > 0)) why = n.card.why;
      else if (n) why = 'other traders outweighed the ' + n.card.why;
      else if (wk.seasonal[t] && pct > 0) why = c.seasonal.why;
      else if (Math.abs(pct) < 0.01) why = 'a quiet week';
      else why = pct > 0 ? 'more buyers than sellers' : 'more sellers than buyers';
      const row = { ticker: t, old, price: nu, pct, why, qty: s.holdings[t] || 0, amt: r2((nu - old) * (s.holdings[t] || 0)) };
      market.push(row);
      const whole = Math.round(pct * 100);
      if (row.qty > 0) lines.push({ text: t + ' ' + (whole > 0 ? '+' : whole < 0 ? '−' : '') + Math.abs(whole) + '%: ' + why + '.', amt: row.amt });
    });

    // Options: one week melts. Expired tickets settle exactly once, then leave the list.
    const keep = [];
    s.options.forEach((o) => {
      o.weeksLeft -= 1;
      const v = optionValue(s, o), diff = r2(v - before[o.id]);
      const m = market.find((x) => x.ticker === o.ticker);
      const favor = o.type === 'call' ? m.pct > 0 : m.pct < 0;
      const name = 'Your ' + o.ticker + ' ' + o.type;
      if (o.weeksLeft <= 0) {
        s.cash = r2(s.cash + v);
        closeTicket(s, o, v, v > 0 ? 'Expired a winner' : 'Expired worthless');
        settled.push({ id: o.id, ticker: o.ticker, type: o.type, value: v, paid: o.paid });
        lines.push({ text: v > 0 ? name + ' expired and paid $' + v.toFixed(2) + '.' : name + ' expired worthless.', amt: diff });
      } else {
        let why = 'time melted';
        if (diff > 0) why = 'the stock moved your way';
        else if (diff < 0 && !favor && Math.abs(m.pct) >= 0.02) why = 'the stock moved the wrong way';
        const verb = diff >= 0 ? ' gained $' : ' lost $';
        lines.push({ text: name + verb + Math.abs(diff).toFixed(2) + ': ' + why + '.', amt: diff });
        keep.push(o);
      }
    });
    s.options = keep;

    const end = netWorth(s);
    lines.forEach((l) => {
      if (l.amt > 0 && (!s.moves.best || l.amt > s.moves.best.amt)) s.moves.best = { text: 'Week ' + week + ': ' + l.text, amt: l.amt };
      if (l.amt < 0 && (!s.moves.worst || l.amt < s.moves.worst.amt)) s.moves.worst = { text: 'Week ' + week + ': ' + l.text, amt: l.amt };
    });

    // Prediction
    let prediction = null;
    if (s.prediction) {
      const up = wk.returns[s.prediction.ticker] > 0;
      prediction = { ticker: s.prediction.ticker, dir: s.prediction.dir, correct: up === (s.prediction.dir === 'up') };
      s.streaks.predict = prediction.correct ? s.streaks.predict + 1 : 0;
      if (prediction.correct) s.lvl.flags.predCorrect = (s.lvl.flags.predCorrect || 0) + 1;
      if (s.streaks.predict >= 3) addBadge(s, 'news_hound');
    }

    // Smart Stars: up to 5 per week
    const got = {
      div: ownedCount(s) >= 3,
      opt: end > 0 && optionsValue(s) / end <= CONFIG.RISK_GUARD_MAX + 1e-9,
      cash: end > 0 && (s.cash + s.piggy) / end >= 0.10 - 1e-9,
      journal: s.weekTrades.some((id) => { const e = entryById(s, id); return e && e.reason; }),
      predict: !!(prediction && prediction.correct)
    };
    let stars = 0;
    HABITS.forEach((k) => { if (got[k]) { stars++; s.habits[k]++; } });
    s.stars += stars;

    // Streaks and level progress
    s.streaks.piggy = s.piggy > 0 ? s.streaks.piggy + 1 : 0;
    if (s.streaks.piggy >= 6) addBadge(s, 'patient_piggy');
    s.lvl.flags.ownWeeks = ownedCount(s) > 0 ? (s.lvl.flags.ownWeeks || 0) + 1 : 0;
    afterHoldingsChange(s);
    if (s.season.level >= 1) s.lvl.weeks += 1;

    s.history.push({ week, netWorth: end });
    s.season.week += 1;
    s.weekTrades = []; s.prediction = null;

    const report = {
      week, start, end, change: r2(end - start), pct: start > 0 ? (end - start) / start : 0,
      lines, market, settled, interest, stars, got, prediction,
      news: wk.news.map((n) => ({ t: n.card.t, e: n.card.e, h: n.card.h, shrug: n.shrug })),
      low: end < CONFIG.LOW_VALUE, returns: wk.returns
    };
    s.lastReport = report;
    return report;
  }

  // ---------- levels ----------
  function goalMet(s) {
    const f = s.lvl.flags;
    switch (s.season.level) {
      case 1: return !!f.saved;
      case 2: return (f.ownWeeks || 0) >= 2;
      case 3: return !!f.own3;
      case 4: return (f.predCorrect || 0) >= 2;
      case 5: return !!f.callClosed;
      case 6: return !!f.putBought;
      case 7: return optionsPct(s) <= CONFIG.RISK_GUARD_MAX + 1e-9;
      default: return false;
    }
  }
  const weeksToGo = (s) => Math.max(0, (MIN_WEEKS[s.season.level] || 0) - s.lvl.weeks);
  const levelReady = (s) => s.season.level >= 1 && s.season.level <= 7 && weeksToGo(s) === 0 && goalMet(s);
  function advanceLevel(s) {
    s.season.level = Math.min(8, s.season.level + 1);
    s.lvl = { weeks: 0, flags: {} };
  }

  // ---------- seasons ----------
  function endSeason(s) {
    if (s.seasonClosed) return s.pastSeasons[s.pastSeasons.length - 1];
    s.options.forEach((o) => {
      o.weeksLeft = 0;
      const v = optionValue(s, o);
      s.cash = r2(s.cash + v);
      closeTicket(s, o, v, v > 0 ? 'Settled at season end' : 'Expired worthless');
    });
    s.options = [];
    const final = netWorth(s), weeks = s.history.length - 1;
    if (s.history.length) s.history[s.history.length - 1].netWorth = weeks > 0 ? final : CONFIG.START_CASH;
    const growth = Math.max(0, Math.min(50, Math.floor((final - CONFIG.START_CASH) / CONFIG.START_CASH * 100 + 1e-9)));
    const score = growth + s.stars;
    const order = HABITS.slice().sort((a, b) => s.habits[b] - s.habits[a]);
    const each = CONFIG.START_CASH / cos().length;
    const evenSplit = r2(cos().reduce((a, c) => a + each * s.prices[c.ticker] / c.start, 0));
    const piggyOnly = r2(CONFIG.START_CASH * Math.pow(1 + CONFIG.PIGGY_RATE, weeks));
    const vals = s.history.map((h) => h.netWorth);
    const low = Math.min.apply(null, vals);
    if (weeks > 1 && low < CONFIG.START_CASH && final > low) addBadge(s, 'comeback');
    const journalLines = s.journal.filter((j) => j.season === s.season.number && j.reason).length;
    const sum = {
      number: s.season.number, seed: s.season.seed, weeks, final, growth, stars: s.stars, score,
      history: vals, best: s.moves.best, worst: s.moves.worst,
      right: order.slice(0, 2).filter((k) => s.habits[k] > 0), next: order.slice(-2).reverse(),
      habits: Object.assign({}, s.habits), piggyOnly, evenSplit,
      freePlay: !!s.season.freePlay, journalLines
    };
    s.player.xp += score;
    s.player.rank = rankFor(s.player.xp);
    s.pastSeasons.push(sum);
    s.seasonClosed = true;
    return sum;
  }
  function startSeason(s) {
    s.season.number += 1;
    s.season.seed = s.fixedSeed ? s.season.seed + 1 : newSeed();
    s.season.week = 1;
    s.season.freePlay = s.season.level >= 8;
    s.forceSeasonEnd = false;
    s.newsSeen = '';
    freshSeason(s);
  }

  // ---------- save / load (localStorage with an in-memory fallback) ----------
  let persist = true, mem = null;
  function save(s) {
    mem = JSON.stringify(s);
    if (!persist) return;
    try { root.localStorage.setItem(CONFIG.SAVE_KEY, mem); } catch (e) { /* keep in memory */ }
  }
  function load() {
    let raw = null;
    if (persist) { try { raw = root.localStorage.getItem(CONFIG.SAVE_KEY); } catch (e) { raw = null; } }
    raw = raw || mem;
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function clear() {
    mem = null;
    if (!persist) return;
    try { root.localStorage.removeItem(CONFIG.SAVE_KEY); } catch (e) { /* nothing to clear */ }
  }

  // ---------- fast-testing hooks ----------
  function jumpToLevel(s, n) {
    n = Math.max(1, Math.min(8, n));
    if (!s.player.nickname) s.player.nickname = 'Tester';
    s.tutorialDone = true;
    s.season.level = n; s.season.freePlay = n >= 8;
    s.lvl = { weeks: 0, flags: {} };
    for (let i = 0; i <= n; i++) s.lessonSeen[i] = true;
  }
  function skipToWeek(s, w) {
    w = Math.max(1, Math.min(CONFIG.WEEKS, w));
    while (s.season.week < w) ringBell(s);
    s.lastReport = null;
  }

  MQ.game = {
    CONFIG, MIN_WEEKS, RANKS, HABITS, co, cos, newState, plan, weekPlan, rankFor,
    optionValue, optionsValue, sharesValue, netWorth, optionsPct, fee, ownedCount,
    canTrade, piggyOpen, callsOpen, putsOpen, newsOpen, riskGuardOn, riskGuardBlocks,
    buyShares, sellShares, piggyAdd, piggyTake, quote, buyOption, sellOption, weeksRemaining,
    setPrediction, ringBell, goalMet, weeksToGo, levelReady, advanceLevel, endSeason, startSeason,
    addBadge, save, load, clear, setPersist: (v) => { persist = v; }, jumpToLevel, skipToWeek
  };
})(typeof window !== 'undefined' ? window : globalThis);
