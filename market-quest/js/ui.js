// Screens, tutorial overlay and navigation. Rules live in game.js; copy lives in data/lessons.js.
(function () {
  'use strict';
  const MQ = window.MQ, G = MQ.game, L = window.MQ_LESSONS, C = G.CONFIG;
  const app = document.getElementById('app');
  const params = new URLSearchParams(location.search);
  const DEBUG = params.get('debug') === '1';
  const TMO = C.TMO_ENABLED || params.get('tmo') === '1';
  let S = null, handlers = {}, backTo = null;

  // ---------- helpers ----------
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fm = (n) => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sg = (n) => (n >= 0 ? '+' : '−') + '$' + Math.abs(n).toFixed(2);
  const pc = (p) => (p >= 0 ? '+' : '−') + Math.abs(p * 100).toFixed(1) + '%';
  const cls = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : '');
  const tag = (k) => '<span class="tag tag-' + k + '">' + L.tags[k] + '</span>';
  const lv = () => L.levels[S.season.level];
  const newsKey = () => S.season.number + '-' + S.season.week;
  const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const f = handlers[b.dataset.a];
    if (f) f(b);
  });

  function show(inner, h, o) {
    o = o || {};
    closeModal();
    handlers = h || {};
    const bar = S && o.bar !== false ? '<header class="bar">' +
      '<div class="who"><span class="av">' + L.avatars[S.player.avatar] + '</span><b>' + esc(S.player.nickname || 'Player') + '</b><span class="rank">' + S.player.rank + '</span></div>' +
      '<div class="stat stat-cash"><small>Cash</small><b>' + fm(S.cash) + '</b></div>' +
      '<div class="stat"><small>Total value</small><b>' + fm(G.netWorth(S)) + '</b></div>' +
      '<div class="stat"><small>Week</small><b>' + Math.min(S.season.week, C.WEEKS) + ' / ' + C.WEEKS + '</b></div>' +
      '<div class="stat"><small>Smart Stars</small><b>⭐ ' + S.stars + '</b></div></header>' : '';
    const penny = '<aside class="penny' + (o.penny ? '' : ' quiet') + '"><div class="owl" title="Penny the coach">🦉</div>' +
      (o.penny ? '<div class="bubble">' + o.penny + '</div>' : '') + '</aside>';
    app.innerHTML = bar + '<main>' + penny + inner + '</main><footer>' + esc(L.footer) + '</footer>';
    window.scrollTo(0, 0);
  }

  function modal(html, h) {
    closeModal();
    const m = document.createElement('div');
    m.className = 'modal'; m.id = 'modal';
    m.innerHTML = '<div class="box">' + html + '</div>';
    m.addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]');
      if (b && h[b.dataset.m]) h[b.dataset.m](b);
    });
    document.body.appendChild(m);
  }
  function closeModal() { const m = document.getElementById('modal'); if (m) m.remove(); }

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    let box = document.getElementById('toasts');
    if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
    box.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }
  function commit() {
    G.save(S);
    while (S.newBadges.length) {
      const b = L.badges[S.newBadges.shift()];
      toast('New badge: ' + b.pic + ' ' + b.name + '!');
    }
    G.save(S);
  }

  // Simple line chart. series = [{data:[..], color}]
  function chart(cv, series, o) {
    o = o || {};
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = cv.clientHeight || 120;
    cv.width = w * dpr; cv.height = h * dpr;
    const c = cv.getContext('2d');
    c.scale(dpr, dpr); c.clearRect(0, 0, w, h);
    const all = series.reduce((a, s) => a.concat(s.data), o.base != null ? [o.base] : []);
    let mn = o.min != null ? o.min : Math.min.apply(null, all), mx = o.max != null ? o.max : Math.max.apply(null, all);
    if (mx - mn < 1e-9) { mx += 1; mn -= 1; }
    const p = 10, n = o.n || Math.max.apply(null, series.map((s) => s.data.length));
    const X = (i) => p + (w - 2 * p) * (n <= 1 ? 0.5 : i / (n - 1));
    const Y = (v) => h - p - (h - 2 * p) * (v - mn) / (mx - mn);
    if (o.base != null) {
      c.strokeStyle = '#b6c2d9'; c.lineWidth = 1; c.setLineDash([5, 5]);
      c.beginPath(); c.moveTo(p, Y(o.base)); c.lineTo(w - p, Y(o.base)); c.stroke(); c.setLineDash([]);
    }
    series.forEach((s) => {
      c.strokeStyle = s.color; c.fillStyle = s.color; c.lineWidth = 3; c.lineJoin = 'round';
      c.beginPath();
      s.data.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v))));
      c.stroke();
      const li = s.data.length - 1;
      c.beginPath(); c.arc(X(li), Y(s.data[li]), 4, 0, 7); c.fill();
    });
  }

  function reasonBox(value) {
    return '<div class="reason"><label for="reason">Why? One line for your journal <small>(optional, earns a star)</small></label>' +
      '<input id="reason" maxlength="80" autocomplete="off" value="' + esc(value || '') + '" placeholder="I think…">' +
      '<div class="chips">' + L.reasons.map((r) => '<button class="chip" data-a="rs" data-v="' + esc(r) + '">' + esc(r) + '</button>').join('') + '</div></div>';
  }
  const readReason = () => { const i = document.getElementById('reason'); return i ? i.value : ''; };
  const pickReason = (b) => { const i = document.getElementById('reason'); if (i) i.value = b.dataset.v; };
  const optEntries = (season) => S.journal.filter((j) => (j.kind === 'call' || j.kind === 'put') && j.result != null && (season == null || j.season === season));

  // ---------- navigation ----------
  const V = {};
  function go(name, arg) { V[name](arg); }

  // Decides the next screen from the saved state, so Continue always lands in the right place.
  function route() {
    if (!S.player.nickname) return go('nick');
    if (!S.tutorialDone) return go('home', { tut: 0 });
    if (S.pendingPro) {
      if (optEntries(S.pendingPro[0] === 'S' ? Number(S.pendingPro.slice(1)) : null).length) return go('pro');
      S.pendingPro = null;
    }
    if (S.season.week > C.WEEKS || S.forceSeasonEnd) return go('seasonEnd');
    if (G.levelReady(S)) return go('quiz');
    if (!S.lessonSeen[S.season.level]) return go('map');
    if (G.newsOpen(S) && S.newsSeen !== newsKey()) return go('news');
    return go('home');
  }

  // 1. Title
  V.title = () => {
    const has = !!G.load();
    S = null;
    show('<div class="center title"><div class="logo">📈 Market Quest</div>' +
      '<p class="lead">Get $500 in pretend cash. Grow it for 12 weeks. Learn how the market works.</p>' +
      (has ? '<button class="btn big" data-a="cont">Continue</button><button class="btn big alt" data-a="play">New Game</button>'
        : '<button class="btn big" data-a="play">Play</button>') +
      '<button class="btn ghost" data-a="grown">Grown-ups</button></div>', {
      cont() { S = G.load(); route(); },
      play() {
        const start = () => { G.clear(); S = boot(); if (S.tutorialDone) route(); else go('grownNote'); };
        if (!has) return start();
        modal('<h2>Start a new game?</h2><p>This erases your saved game on this device.</p>' +
          '<div class="row"><button class="btn" data-m="y">Yes, start over</button><button class="btn alt" data-m="n">No, go back</button></div>',
          { y() { closeModal(); start(); }, n: closeModal });
      },
      grown() { go('grownups'); }
    }, { bar: false, penny: 'Hi! I’m Penny. Ready to learn about money?' });
  };

  // 2. Grown-up note (first run only)
  V.grownNote = () => {
    show('<div class="card narrow"><h2>A note for grown-ups</h2><ul>' + L.grownups.note.map((t) => '<li>' + esc(t) + '</li>').join('') +
      '</ul><button class="btn big" data-a="ok">OK, let’s play</button></div>', { ok() { go('nick'); } }, { bar: false });
  };

  // 3. Nickname + avatar
  V.nick = () => {
    let av = S.player.avatar || 0;
    const draw = (name) => show('<div class="card narrow"><h2>Pick a nickname</h2>' +
      '<p>Use a fun made-up name. Don’t use your real name.</p>' +
      '<input id="nick" class="bigin" maxlength="12" autocomplete="off" placeholder="Ace" value="' + esc(name) + '">' +
      '<h2>Pick an avatar</h2><div class="avatars">' + L.avatars.map((a, i) =>
        '<button class="avbtn' + (i === av ? ' on' : '') + '" data-a="av" data-i="' + i + '" aria-label="Avatar ' + (i + 1) + '">' + a + '</button>').join('') +
      '</div><button class="btn big" data-a="ok">Next</button></div>', {
      av(b) { av = Number(b.dataset.i); draw(document.getElementById('nick').value); },
      ok() {
        const n = document.getElementById('nick').value.trim().slice(0, 12);
        if (!n) return toast('Type a nickname first.');
        S.player.nickname = n; S.player.avatar = av; commit(); route();
      }
    }, { bar: false, penny: 'What should I call you?' });
    draw(S.player.nickname || '');
  };

  // 5. Level map
  V.map = () => {
    const cur = S.season.level, seen = S.lessonSeen[cur];
    show('<h1>Level Map</h1><div class="trail">' + L.levels.map((l) => {
      const st = l.id < cur ? 'done' : l.id === cur ? 'now' : 'locked';
      return '<button class="lvl ' + st + '" data-a="lvl" data-i="' + l.id + '"' + (st === 'locked' ? ' disabled' : '') + '>' +
        '<span class="num">' + (st === 'done' ? '✅' : st === 'locked' ? '🔒' : l.id) + '</span>' +
        '<span><b>' + esc(l.name) + '</b><small>' + esc(l.lesson) + '</small></span></button>';
    }).join('') + '</div>' +
      '<button class="btn big" data-a="play">' + (seen ? 'Keep playing' : 'Start Level ' + cur + ': ' + esc(lv().name)) + '</button>' +
      '<div class="row"><button class="btn alt" data-a="trophy">🏆 Trophy Room</button><button class="btn alt" data-a="journal">📓 Journal</button>' +
      '<button class="btn alt" data-a="gloss">📖 Glossary</button><button class="btn ghost" data-a="quit">Title screen</button></div>', {
      lvl(b) { const i = Number(b.dataset.i); if (L.levels[i].cards) go('lesson', i); },
      play() { if (seen) route(); else go('lesson', cur); },
      trophy() { backTo = 'map'; go('trophy'); }, journal() { backTo = 'map'; go('journal'); },
      gloss() { backTo = 'map'; go('glossary'); }, quit() { go('title'); }
    }, { penny: seen ? 'Tap a finished level to read its lesson again.' : 'New level unlocked! New thing: ' + esc(lv().unlock) + '.' });
  };

  // 7. Lesson cards
  V.lesson = (n) => {
    const l = L.levels[n], cards = l.cards;
    let i = 0;
    const draw = () => show('<div class="card narrow lesson"><small>Level ' + n + ' · ' + esc(l.name) + ' · Card ' + (i + 1) + ' of ' + cards.length + '</small>' +
      '<div class="pic">' + cards[i].pic + '</div>' + (cards[i].title ? '<h2>' + esc(cards[i].title) + '</h2>' : '') +
      '<p class="big">' + esc(cards[i].text) + '</p>' +
      '<div class="row"><button class="btn alt" data-a="back"' + (i ? '' : ' disabled') + '>Back</button>' +
      '<button class="btn" data-a="next">' + (i === cards.length - 1 ? 'Got it!' : 'Next') + '</button></div></div>', {
      back() { i--; draw(); },
      next() {
        if (i < cards.length - 1) { i++; return draw(); }
        if (n === S.season.level) { S.lessonSeen[n] = true; commit(); route(); } else go('map');
      }
    });
    draw();
  };

  // 8. Home (Market Board) + 4. Tutorial overlay
  V.home = (o) => {
    o = o || {};
    const tut = o.tut != null ? o.tut : null, step = tut != null ? L.tutorial[tut] : null;
    const fake = { LEMN: 0.03, BIKE: 0.01, BOTS: -0.04, KICK: 0.06, SPLS: -0.02 };
    const tiles = G.cos().map((c) => {
      const h = S.priceHist[c.ticker], last = h.length > 1 ? (h[h.length - 1] - h[h.length - 2]) / h[h.length - 2] : 0;
      const ch = tut != null ? fake[c.ticker] : last, own = S.holdings[c.ticker] || 0;
      const locked = tut == null && !G.canTrade(S, c.ticker);
      return '<button class="tile co' + (locked ? ' locked' : '') + '" data-a="co" data-t="' + c.ticker + '">' +
        '<span class="emo">' + c.emoji + '</span><b>' + esc(c.name) + '</b><small>' + c.ticker + (locked ? ' · 🔒' : '') + '</small>' +
        '<span class="price">' + fm(S.prices[c.ticker]) + '</span>' +
        '<span class="arrow ' + cls(ch) + '">' + (ch > 0 ? '▲' : ch < 0 ? '▼' : '•') + ' ' + (ch ? pc(ch) : 'new') + '</span>' +
        '<small class="own">' + (own ? 'You own ' + own : '&nbsp;') + '</small></button>';
    }).join('');
    const piggy = (tut != null || G.piggyOpen(S)) ? '<button class="tile piggy" data-a="piggy"><span class="emo">🐷</span><b>Piggy Bank</b><small>Savings</small>' +
      '<span class="price">' + fm(S.piggy) + '</span><span class="arrow up">+0.25% a week</span><small class="own">Never goes down</small></button>' : '';
    const shop = G.callsOpen(S) ? '<button class="tile shop" data-a="shop"><span class="emo">🎟️</span><b>Options Shop</b><small>Calls' + (G.putsOpen(S) ? ' and puts' : ' only') + '</small>' +
      '<span class="price">' + fm(G.optionsValue(S)) + '</span><span class="arrow">' + S.options.length + ' ticket' + (S.options.length === 1 ? '' : 's') + '</span><small class="own">' + (G.riskGuardOn(S) ? '🛡️ Risk Guard on' : 'Risk Guard off') + '</small></button>' : '';
    let goal = '';
    if (tut == null) {
      const met = G.goalMet(S), n = G.weeksToGo(S);
      const status = S.season.level >= 8 ? '' : met ? (n ? L.goalHints.waiting.replace('{n}', n) : L.goalHints.done) : '';
      goal = '<div class="goal">🎯 <b>Level ' + S.season.level + ' goal:</b> ' + esc(lv().goal) + '. <span>' + status + '</span></div>';
    }
    const tutBox = step ? '<div class="tut"><div class="owl">🦉</div><div><b>Step ' + (tut + 1) + ' – ' + esc(step.title) + '</b><p>' + esc(step.text) + '</p>' +
      (step.sample ? '<div class="sample"><b>Week Report</b><div>Total value: $500.00 → $512.00 <span class="up">+$12.00</span></div><div>LEMN +4%: heat wave.</div><div>BOTS −3%: more sellers than buyers.</div></div>' : '') +
      (tut < 7 ? '<button class="btn" data-a="tnext">Next</button>' : '<p class="hint">👆 Tap Sunny Lemonade.</p>') + '</div></div>' : '';
    const h = tut != null ? {
      tnext() { go('home', { tut: tut + 1 }); },
      co(b) { if (tut === 7 && b.dataset.t === 'LEMN') go('company', { t: 'LEMN', tut: true }); }
    } : {
      co(b) { go('company', { t: b.dataset.t }); },
      piggy() { go('piggy'); }, shop() { go('shop'); },
      news() { go('news'); }, journal() { backTo = 'home'; go('journal'); },
      map() { go('map'); }, gloss() { backTo = 'home'; go('glossary'); },
      bell() { const rep = G.ringBell(S); commit(); go('bell', rep); }
    };
    let penny = null;
    if (tut == null) penny = G.netWorth(S) < C.LOW_VALUE ? L.coach.low : (S.weekTrades.length ? 'Done deciding? Ring the bell!' : L.coach.nothing + ' Pick a move, or ring the bell.');
    show(tutBox + goal + '<div class="tiles">' + tiles + piggy + shop + '</div>' +
      '<div class="row">' + (G.newsOpen(S) ? '<button class="btn alt" data-a="news">📰 Morning News</button>' : '') +
      '<button class="btn alt" data-a="journal">📓 Journal</button><button class="btn alt" data-a="gloss">📖 Glossary</button><button class="btn alt" data-a="map">🗺️ Level Map</button></div>' +
      '<button class="bell" data-a="bell">🔔 Ring the Bell<small>Play Week ' + S.season.week + '</small></button>', h, { penny });
    if (step && step.hl) document.querySelectorAll(step.hl).forEach((el) => el.classList.add('pulse'));
  };

  // 9. Company card
  V.company = (o) => {
    const t = o.t, tut = !!o.tut, c = G.co(t);
    let qty = tut ? 5 : (o.qty || 1);
    const bars = { low: 1, lowmed: 2, med: 3, high: 4 }[c.vol], names = { low: 'Calm', lowmed: 'Mostly calm', med: 'Jumpy', high: 'Very jumpy' };
    const draw = (reason) => {
      const price = S.prices[t], own = S.holdings[t] || 0, f = G.fee(S), locked = !tut && !G.canTrade(S, t);
      show('<div class="card"><div class="cohead"><span class="emo big">' + c.emoji + '</span><div><h1>' + esc(c.name) + ' <small>' + t + '</small></h1>' +
        '<p>' + esc(c.about) + '</p></div><div class="cprice">' + fm(price) + '<small>per share</small></div></div>' +
        '<canvas id="cv" class="chart"></canvas>' +
        '<div class="facts"><div><small>Jumpiness</small><b class="meter">' + '▮'.repeat(bars) + '<i>' + '▮'.repeat(4 - bars) + '</i> ' + names[c.vol] + '</b></div>' +
        '<div><small>Kind of business</small><b>' + c.sector + '</b></div>' +
        '<div><small>Your shares</small><b>' + own + ' = ' + fm(own * price) + '</b></div></div>' +
        (locked ? '<p class="note">🔒 You can trade this company in ' + (S.season.level < 2 && (t === 'LEMN' || t === 'BIKE') ? 'Level 2' : 'Level 3') + '.</p>' :
          '<div class="trade">' + tag('investing') +
          '<div class="stepper">' + (tut ? '' : '<button class="btn sq" data-a="m5">−5</button><button class="btn sq" data-a="m1">−</button>') +
          '<span class="qty">' + qty + ' share' + (qty === 1 ? '' : 's') + '</span>' +
          (tut ? '' : '<button class="btn sq" data-a="p1">+</button><button class="btn sq" data-a="p5">+5</button>') + '</div>' +
          '<p class="cost">' + qty + ' × ' + fm(price) + ' = <b>' + fm(qty * price) + '</b>' + (f ? ' <small>+ $1 trade fee</small>' : '') + '</p>' +
          (tut ? '' : reasonBox(reason)) +
          '<div class="row"><button class="btn big" data-a="buy">Buy ' + qty + '</button>' +
          (tut ? '' : '<button class="btn big alt" data-a="sell"' + (own ? '' : ' disabled') + '>Sell ' + Math.min(qty, own || qty) + '</button>') + '</div></div>') +
        (tut ? '' : '<button class="btn ghost" data-a="back">← Back to the Market Board</button>') + '</div>', {
        m5() { qty = Math.max(1, qty - 5); draw(readReason()); }, m1() { qty = Math.max(1, qty - 1); draw(readReason()); },
        p1() { qty = Math.min(999, qty + 1); draw(readReason()); }, p5() { qty = Math.min(999, qty + 5); draw(readReason()); },
        rs: pickReason,
        buy() {
          const r = G.buyShares(S, t, qty, readReason(), { tutorial: tut });
          if (!r.ok) return toast(r.msg);
          if (tut) {
            S.tutorialDone = true; G.advanceLevel(S); commit();
            return modal('<div class="pic">🎉</div><h2>You own 5 shares of Sunny Lemonade!</h2><p>That’s 5 tiny pieces of the company. Now let’s start Level 1.</p>' +
              '<button class="btn big" data-m="ok">Let’s go!</button>', { ok() { closeModal(); route(); } });
          }
          commit(); toast('Bought ' + qty + ' ' + t + ' for ' + fm(r.cost) + '.'); qty = 1; draw('');
        },
        sell() {
          const n = Math.min(qty, own);
          const r = G.sellShares(S, t, n, readReason());
          if (!r.ok) return toast(r.msg);
          commit(); toast('Sold ' + n + ' ' + t + ' for ' + fm(r.got) + '.'); qty = 1; draw('');
        },
        back() { go('home'); }
      }, { penny: tut ? 'Tap Buy to get 5 shares of Sunny Lemonade.' : null });
      chart(document.getElementById('cv'), [{ data: S.priceHist[t], color: c.color }], { n: Math.max(2, S.priceHist[t].length) });
    };
    draw('');
  };

  // 10. Piggy Bank
  V.piggy = () => {
    const btn = (a, v, label, max) => '<button class="btn' + (a === 'take' ? ' alt' : '') + '" data-a="' + a + '" data-v="' + v + '"' + (max >= v && v > 0 ? '' : ' disabled') + '>' + label + '</button>';
    show('<div class="card narrow"><div class="pic">🐷</div><h1>Piggy Bank</h1>' + tag('saving') +
      '<p class="bal">' + fm(S.piggy) + '</p><p>Grows 0.25% every week. That’s about 3% in a season. It never goes down.</p>' +
      '<h2>Add from cash (' + fm(S.cash) + ')</h2><div class="row">' + btn('add', 10, 'Add $10', S.cash) + btn('add', 50, 'Add $50', S.cash) + btn('add', 100, 'Add $100', S.cash) + '</div>' +
      '<h2>Take out</h2><div class="row">' + btn('take', 10, 'Take $10', S.piggy) + btn('take', 50, 'Take $50', S.piggy) + btn('take', S.piggy, 'Take all', S.piggy) + '</div>' +
      '<button class="btn ghost" data-a="back">← Back to the Market Board</button></div>', {
      add(b) { const r = G.piggyAdd(S, Number(b.dataset.v)); if (!r.ok) return toast(r.msg); commit(); go('piggy'); },
      take(b) { const r = G.piggyTake(S, Number(b.dataset.v)); if (!r.ok) return toast(r.msg); commit(); go('piggy'); },
      back() { go('home'); }
    }, { penny: 'Slow and safe. Savings never drop.' });
  };

  // 11. Options Shop
  const ice = (o) => '<span class="ice" title="Weeks left">' + '🧊'.repeat(Math.max(0, o.weeksLeft)) + '<i>' + '💧'.repeat(Math.max(0, o.weeks - o.weeksLeft)) + '</i> ' + o.weeksLeft + ' week' + (o.weeksLeft === 1 ? '' : 's') + ' left</span>';
  V.shop = (o) => {
    const sel = Object.assign({ t: 'BOTS', type: 'call', strike: null, weeks: null }, o || {});
    const draw = (reason) => {
      const c = G.co(sel.t), price = S.prices[sel.t];
      const ks = MQ.strikes(price), ws = MQ.expirations(G.weeksRemaining(S));
      if (!ks.includes(sel.strike)) sel.strike = ks[sel.type === 'call' ? ks.length - 1 : 0];
      if (!ws.includes(sel.weeks)) sel.weeks = ws[Math.min(1, ws.length - 1)];
      if (sel.type === 'put' && !G.putsOpen(S)) sel.type = 'call';
      const q = G.quote(S, sel.t, sel.type, sel.strike, sel.weeks);
      const chip = (a, v, label, on, dis) => '<button class="chip' + (on ? ' on' : '') + '" data-a="' + a + '" data-v="' + v + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>';
      const kName = (k, i) => fm(k).replace('.00', '') + ' <small>' + (ks.length === 3 ? ['below', 'at', 'above'][i] : '') + '</small>';
      const mine = S.options.length ? S.options.map((op) => {
        const v = G.optionValue(S, op);
        return '<div class="ticket mine"><b>' + op.id + ' · ' + op.ticker + ' $' + op.strike + ' ' + op.type + '</b>' + ice(op) +
          '<span>Paid ' + fm(op.paid) + ' · Worth now <b class="' + cls(v - op.paid) + '">' + fm(v) + '</b></span><span>Most you can lose: ' + fm(op.paid) + '</span>' +
          '<button class="btn alt" data-a="sellop" data-v="' + op.id + '">Sell back for ' + fm(v) + '</button></div>';
      }).join('') : '<p class="note">No tickets yet.</p>';
      show('<h1>🎟️ Options Shop</h1><div class="cols"><div class="card">' + tag('speculating') +
        '<h2>1. Pick a company</h2><div class="chips">' + G.cos().map((x) => chip('t', x.ticker, x.emoji + ' ' + x.ticker + ' ' + fm(S.prices[x.ticker]), x.ticker === sel.t)).join('') + '</div>' +
        '<h2>2. Call or put?</h2><div class="chips">' + chip('type', 'call', '📣 Call (wins if it goes up)', sel.type === 'call') +
        chip('type', 'put', (G.putsOpen(S) ? '☂️ Put (wins if it goes down)' : '🔒 Put (Level 6)'), sel.type === 'put', !G.putsOpen(S)) + '</div>' +
        '<h2>3. Strike price</h2><div class="chips">' + ks.map((k, i) => chip('k', k, kName(k, i), k === sel.strike)).join('') + '</div>' +
        '<h2>4. How many weeks?</h2><div class="chips">' + ws.map((w) => chip('w', w, w + ' week' + (w === 1 ? '' : 's'), w === sel.weeks)).join('') + '</div>' +
        '<div class="ticket"><b>' + c.emoji + ' ' + sel.t + ' ' + fm(sel.strike).replace('.00', '') + ' ' + cap(sel.type) + '</b>' +
        ice({ weeksLeft: sel.weeks, weeks: sel.weeks }) +
        '<span>Wins at the end if ' + sel.t + ' is ' + (sel.type === 'call' ? 'above' : 'below') + ' ' + fm(sel.strike) + '. It is ' + fm(price) + ' now.</span>' +
        '<span>Premium: ' + fm(q.perShare) + ' a share × 10 shares = <b>' + fm(q.cost) + '</b>' + (q.fee ? ' <small>+ $1 trade fee</small>' : '') + '</span>' +
        '<span class="lose">Most you can lose: ' + fm(q.cost) + '</span>' +
        (DEBUG ? '<code>intrinsic ' + q.intrinsic + ' + time ' + q.time + ' (' + price + ' × ' + MQ.JUMP[c.vol] + ' × ' + sel.weeks + ' × 0.02) · options after buy ' + (q.pctAfter * 100).toFixed(2) + '%</code>' : '') +
        '</div>' + reasonBox(reason) +
        '<button class="btn big" data-a="buy">Buy this ticket</button>' +
        (S.season.level >= 8 ? '<label class="check"><input type="checkbox" id="rg"' + (S.riskGuard !== false ? ' checked' : '') + '> 🛡️ Risk Guard (options at most 20% of your value)</label>' : '') +
        '</div><div class="card"><h2>My tickets</h2>' + mine + '</div></div>' +
        '<button class="btn ghost" data-a="back">← Back to the Market Board</button>', {
        t(b) { sel.t = b.dataset.v; sel.strike = null; draw(readReason()); },
        type(b) { sel.type = b.dataset.v; sel.strike = null; draw(readReason()); },
        k(b) { sel.strike = Number(b.dataset.v); draw(readReason()); },
        w(b) { sel.weeks = Number(b.dataset.v); draw(readReason()); },
        rs: pickReason,
        buy() {
          const reason = readReason();
          if (q.cost + q.fee > S.cash) return toast('Not enough cash for that ticket.');
          if (q.blocked) return modal('<div class="pic">🛡️</div><h2>Risk Guard</h2><p>' + L.coach.riskGuard.replace('{pct}', (q.pctAfter * 100).toFixed(0)) + '</p><button class="btn" data-m="ok">OK</button>', { ok: closeModal });
          modal('<div class="pic">🎟️</div><h2>You could lose all ' + fm(q.cost) + ' of this ticket. Is that OK?</h2>' +
            '<div class="row"><button class="btn" data-m="y">Yes, buy it</button><button class="btn alt" data-m="n">No, go back</button></div>', {
            y() {
              closeModal();
              const r = G.buyOption(S, sel.t, sel.type, sel.strike, sel.weeks, reason);
              if (!r.ok) return toast(r.msg);
              commit(); toast('Ticket ' + r.entry.id + ' bought for ' + fm(r.cost) + '.'); draw('');
            },
            n: closeModal
          });
        },
        sellop(b) {
          const r = G.sellOption(S, b.dataset.v);
          if (!r.ok) return toast(r.msg);
          commit(); toast('Sold back for ' + fm(r.value) + ' (' + sg(r.result) + ').'); draw(readReason());
        },
        back() { go('home'); }
      }, { penny: 'Tickets melt like ice cubes. Many end at $0. Keep them small!' });
      const rg = document.getElementById('rg');
      if (rg) rg.addEventListener('change', () => { S.riskGuard = rg.checked; commit(); draw(readReason()); });
    };
    draw('');
  };

  // 12. News cards
  V.news = () => {
    const wk = G.weekPlan(S), first = wk.news[0];
    S.newsSeen = newsKey(); G.save(S);
    const draw = () => show('<h1>📰 Morning News · Week ' + S.season.week + '</h1><div class="newsrow">' + wk.news.map((n) => {
      const c = G.co(n.card.t);
      return '<div class="news flip"><div class="emo big">' + n.card.e + '</div><small>' + c.emoji + ' ' + esc(c.name) + ' (' + c.ticker + ')</small><p class="big">' + esc(n.card.h) + '</p></div>';
    }).join('') + '</div>' +
      '<div class="card narrow"><h2>Predict: will ' + first.card.t + ' go up or down this week?</h2>' +
      (S.prediction ? '<p class="big">You guessed: <b>' + (S.prediction.dir === 'up' ? '▲ Up' : '▼ Down') + '</b></p>' :
        '<div class="row"><button class="btn big up-b" data-a="up">▲ Up</button><button class="btn big down-b" data-a="down">▼ Down</button></div>') +
      '<button class="btn ' + (S.prediction ? 'big' : 'ghost') + '" data-a="go">' + (S.prediction ? 'To the Market Board' : 'Skip the guess') + '</button></div>', {
      up() { G.setPrediction(S, 'up'); commit(); draw(); },
      down() { G.setPrediction(S, 'down'); commit(); draw(); },
      go() { go('home'); }
    }, { penny: 'Good news does not always mean the price goes up. Nobody knows for sure!' });
    draw();
  };

  // Ring the Bell: 3-second animated chart of the week
  V.bell = (rep) => {
    show('<div class="card"><h1>🔔 Week ' + rep.week + ' is playing…</h1><canvas id="cv" class="chart tall"></canvas>' +
      '<div class="legend">' + G.cos().map((c) => '<span><i style="background:' + c.color + '"></i>' + c.ticker + '</span>').join('') + '</div>' +
      '<button class="btn ghost" data-a="skip">Skip</button></div>', { skip() { done = true; go('report', rep); } }, { bar: false });
    let done = false;
    const N = 30, dur = DEBUG ? 300 : 3000, cv = document.getElementById('cv');
    const paths = G.cos().map((c) => {
      const r = rep.market.find((m) => m.ticker === c.ticker).pct * 100, d = [0];
      for (let i = 1; i < N; i++) d.push(r * i / (N - 1) + (i < N - 1 ? (Math.random() - 0.5) * (Math.abs(r) * 0.5 + 0.8) : 0));
      return { data: d, color: c.color };
    });
    const all = paths.reduce((a, p) => a.concat(p.data), []);
    const mn = Math.min.apply(null, all), mx = Math.max.apply(null, all), t0 = performance.now();
    (function frame(now) {
      if (done || !cv.isConnected) return;
      const k = Math.min(1, (now - t0) / dur), upto = Math.max(2, Math.ceil(k * N));
      chart(cv, paths.map((p) => ({ data: p.data.slice(0, upto), color: p.color })), { n: N, min: mn, max: mx, base: 0 });
      if (k < 1) requestAnimationFrame(frame); else setTimeout(() => { if (!done) { done = true; go('report', rep); } }, 400);
    })(t0);
  };

  // 13. Week report
  V.report = (rep) => {
    const stars = G.HABITS.map((k) => '<li class="' + (rep.got[k] ? 'got' : 'miss') + '">' + (rep.got[k] ? '⭐' : '☆') + ' ' + esc(L.habits[k].label) + '</li>').join('');
    const worthless = rep.settled.some((x) => x.value === 0);
    show('<div class="card"><h1>Week ' + rep.week + ' Report</h1>' +
      '<div class="bigline">' + fm(rep.start) + ' → <b>' + fm(rep.end) + '</b> <span class="' + cls(rep.change) + '">' + sg(rep.change) + ' (' + pc(rep.pct) + ')</span></div>' +
      '<h2>Why your money moved</h2><ul class="why">' + (rep.lines.length ? rep.lines.map((l) => '<li><span>' + esc(l.text) + '</span><b class="' + cls(l.amt) + '">' + sg(l.amt) + '</b></li>').join('') : '<li><span>You had no shares or tickets this week.</span></li>') +
      (rep.interest > 0 ? '<li><span>Piggy Bank grew a little.</span><b class="up">' + sg(rep.interest) + '</b></li>' : '') + '</ul>' +
      (rep.prediction ? '<p class="note">Your guess: ' + rep.prediction.ticker + ' ' + rep.prediction.dir + '. ' + (rep.prediction.correct ? '✅ You got it!' : '❌ Not this time. Even pros guess wrong a lot.') + '</p>' : '') +
      '<h2>The market this week</h2><div class="mkt">' + rep.market.map((m) => '<div><b>' + m.ticker + '</b><span>' + fm(m.price) + '</span><span class="' + cls(m.pct) + '">' + pc(m.pct) + '</span><small>' + esc(m.why) + '</small>' +
        (DEBUG ? '<code>r=' + rep.returns[m.ticker].toFixed(4) + '</code>' : '') + '</div>').join('') + '</div>' +
      '<h2>Smart Stars earned: ' + rep.stars + ' of 5</h2><ul class="stars">' + stars + '</ul>' +
      '<button class="btn big" data-a="next">' + (rep.week >= C.WEEKS ? 'See my Season Report Card' : 'Next Week') + '</button></div>',
      { next() { route(); } },
      { penny: rep.low ? L.coach.low : worthless ? L.coach.worthless : (rep.change >= 0 ? 'Nice week! Do you know why it went up?' : 'Down weeks happen. Mistakes are OK. That’s how you learn.') });
  };

  // 14a. Level check (3 questions, pass with 2)
  V.quiz = () => {
    const n = S.season.level, qs = L.levels[n].quiz;
    let i = 0, score = 0, picked = null;
    const draw = () => {
      const q = qs[i];
      show('<div class="card narrow"><small>Level ' + n + ' Check · Question ' + (i + 1) + ' of 3</small><h2>' + esc(q.q) + '</h2><div class="answers">' +
        q.a.map((a, k) => '<button class="btn ans' + (picked != null ? (k === q.c ? ' right' : k === picked ? ' wrong' : '') : '') + '" data-a="pick" data-k="' + k + '"' + (picked != null ? ' disabled' : '') + '>' + esc(a) + '</button>').join('') + '</div>' +
        (picked != null ? '<p class="big">' + (picked === q.c ? '✅ Right! ' : '❌ Not quite. The answer is “' + esc(q.a[q.c]) + '.” ') + esc(q.why) + '</p><button class="btn big" data-a="next">Next</button>' : '') + '</div>', {
        pick(b) { picked = Number(b.dataset.k); if (picked === q.c) score++; draw(); },
        next() { picked = null; if (++i < qs.length) draw(); else finish(); }
      }, { penny: 'No tricks. Wrong answers are OK. I’ll show you why.' });
    };
    const finish = () => {
      if (score < 2) {
        return show('<div class="card narrow"><div class="pic">🦉</div><h2>You got ' + score + ' of 3.</h2><p class="big">You need 2 to pass. No problem. Let’s try again.</p>' +
          '<div class="row"><button class="btn" data-a="again">Try again</button><button class="btn alt" data-a="lesson">Read the lesson again</button></div></div>',
          { again() { go('quiz'); }, lesson() { S.lessonSeen[n] = false; go('lesson', n); } });
      }
      G.advanceLevel(S);
      if ((n === 5 || n === 7) && optEntries().length) S.pendingPro = 'L' + n;
      if (S.season.level === 8) { if (S.season.week > 1) S.forceSeasonEnd = true; else S.season.freePlay = true; }
      commit();
      show('<div class="card narrow"><div class="pic">🎉</div><h1>Level ' + n + ' complete!</h1><p class="big">You got ' + score + ' of 3. New thing unlocked: <b>' + esc(lv().unlock) + '</b>.</p>' +
        '<button class="btn big" data-a="ok">Keep going</button></div>', { ok() { route(); } });
    };
    draw();
  };

  // 14b. Season report card
  V.seasonEnd = () => {
    const sum = G.endSeason(S); commit();
    const mx = Math.max(sum.final, sum.piggyOnly, sum.evenSplit, 1);
    const bar = (label, v, c) => '<div class="cmp"><span>' + label + '</span><div><i style="width:' + Math.max(2, v / mx * 100) + '%;background:' + c + '"></i></div><b>' + fm(v) + '</b></div>';
    const li = (a, f) => (a.length ? a : []).map((k) => '<li>' + esc(L.habits[k][f]) + '</li>').join('');
    show('<div class="card"><h1>Season ' + sum.number + ' Report Card</h1>' +
      '<div class="bigline">$500.00 → <b>' + fm(sum.final) + '</b> <span class="' + cls(sum.final - 500) + '">' + sg(sum.final - 500) + '</span>' + (sum.weeks < C.WEEKS ? ' <small>(' + sum.weeks + ' weeks)</small>' : '') + '</div>' +
      '<canvas id="cv" class="chart tall"></canvas>' +
      '<div class="cols"><div><h2>Best move</h2><p>' + (sum.best ? esc(sum.best.text) + ' <b class="up">' + sg(sum.best.amt) + '</b>' : 'No winning move this season.') + '</p>' +
      '<h2>Worst move</h2><p>' + (sum.worst ? esc(sum.worst.text) + ' <b class="down">' + sg(sum.worst.amt) + '</b>' : 'No losing move this season.') + '</p></div>' +
      '<div><h2>What went right</h2><ul>' + (li(sum.right, 'right') || '<li>You finished the season. That counts!</li>') + '</ul>' +
      '<h2>What to try next</h2><ul>' + li(sum.next, 'next') + '</ul></div></div>' +
      '<h2>You vs. two simple plans</h2>' + bar('You', sum.final, '#2563eb') + bar('Only the Piggy Bank', sum.piggyOnly, '#f59e0b') + bar('Split evenly across all 5 companies', sum.evenSplit, '#16a34a') +
      '<h2>Smart Stars by habit</h2><ul class="stars">' + G.HABITS.map((k) => '<li>⭐ ' + sum.habits[k] + ' · ' + esc(L.habits[k].label) + '</li>').join('') + '</ul>' +
      (sum.freePlay ? '<p class="note">Free Play goal: finish the season ✅ · write 3 journal lines ' + (sum.journalLines >= 3 ? '✅' : '(' + sum.journalLines + ' of 3)') + '</p>' : '') +
      '<div class="score"><div><small>Growth Points</small><b>' + sum.growth + '</b></div><div>+</div><div><small>Smart Stars</small><b>' + sum.stars + '</b></div><div>=</div>' +
      '<div><small>Season Score</small><b>' + sum.score + '</b></div><div class="xp"><small>Rank</small><b>' + S.player.rank + ' · ' + S.player.xp + ' XP</b></div></div>' +
      '<button class="btn big" data-a="next">Start a new season at $500</button></div>', {
      next() {
        if (sum.freePlay && optEntries(sum.number).length) S.pendingPro = 'S' + sum.number;
        G.startSeason(S); commit(); route();
      }
    }, { penny: sum.score >= 30 ? 'Great season! Smart habits beat lucky bets.' : 'Every season teaches something. This one is saved in your Trophy Room.' });
    chart(document.getElementById('cv'), [{ data: sum.history, color: '#2563eb' }], { base: 500, n: Math.max(2, sum.history.length) });
  };

  // 15. Journal
  V.journal = () => {
    const rows = S.journal.slice().reverse().map((j) => '<div class="jrow"><div><b>' + j.id + '</b> <small>Season ' + j.season + ' · Week ' + j.week + '</small>' +
      '<div>' + esc(j.text) + (j.closed ? ' · ' + esc(j.closed) : '') + '</div><div class="jreason">' + (j.reason ? '“' + esc(j.reason) + '”' : '<i>No note yet</i>') + '</div></div>' +
      '<div class="jside">' + (j.result != null ? '<b class="' + cls(j.result) + '">' + sg(j.result) + '</b>' : '') +
      '<button class="btn alt" data-a="note" data-id="' + j.id + '" data-s="' + j.season + '">✏️ Note</button></div></div>').join('');
    show('<h1>📓 Journal</h1><div class="card">' + (rows || '<p class="note">No trades yet. Every trade you make shows up here.</p>') + '</div>' +
      '<button class="btn ghost" data-a="back">← Back</button>', {
      note(b) {
        const j = S.journal.find((x) => x.id === b.dataset.id && String(x.season) === b.dataset.s);
        modal('<h2>Note for ' + j.id + '</h2><input id="jn" class="bigin" maxlength="80" autocomplete="off" value="' + esc(j.reason || '') + '" placeholder="Why did you make this trade?">' +
          '<div class="row"><button class="btn" data-m="save">Save</button><button class="btn alt" data-m="x">Cancel</button></div>', {
          save() { j.reason = document.getElementById('jn').value.trim().slice(0, 80); closeModal(); commit(); go('journal'); },
          x: closeModal
        });
      },
      back() { go(backTo || 'home'); }
    }, { penny: 'Real traders write down every trade.' });
  };

  // 16. Practice Like a Pro
  const cardText = (j) => ['Trade code: ' + j.id, 'Company: ' + j.ticker + ' (' + G.co(j.ticker).name + ', made-up company)', 'Type: ' + cap(j.kind),
    'Strike: $' + j.strike, 'Expiration: Week ' + j.expWeek, 'Premium paid: $' + j.paid.toFixed(2),
    'Result: ' + sg(j.result) + ' (' + pc(j.result / j.paid) + ')', 'Reason: ' + (j.reason || '(none written)'), 'Note: Market Quest practice – not real'].join('\n');
  V.pro = () => {
    const key = S.pendingPro, list = optEntries(key[0] === 'S' ? Number(key.slice(1)) : null).slice(-6);
    const finish = (stars) => {
      if (!S.tmoReviewed.includes(key)) S.tmoReviewed.push(key);
      G.addBadge(S, 'pro_journal'); S.stars += stars; S.pendingPro = null; commit();
      show('<div class="card narrow"><div class="pic">📓</div><h1>Review done!</h1><p class="big">+' + stars + ' Smart Stars. Your Trade Cards are saved in your Journal.</p>' +
        '<button class="btn big" data-a="ok">Keep going</button></div>', { ok() { route(); } });
    };
    const reflect = (stars) => {
      let i = 0;
      const draw = () => show('<div class="card narrow"><small>Review Check · ' + (i + 1) + ' of 3</small><h2>' + esc(L.reflection[i].q) + '</h2><div class="answers">' +
        L.reflection[i].a.map((a) => '<button class="btn ans" data-a="pick">' + esc(a) + '</button>').join('') + '</div></div>',
        { pick() { if (++i < 3) draw(); else finish(stars); } }, { penny: 'There is no wrong answer here. Just think it over.' });
      draw();
    };
    const cards = (outside) => show('<h1>Practice Like a Pro</h1><div class="print-area"><div class="tcards">' + list.map((j, i) =>
      '<div class="tcard"><pre>' + esc(cardText(j)) + '</pre><button class="btn alt noprint" data-a="copy" data-i="' + i + '">Copy</button></div>').join('') + '</div></div>' +
      '<div class="card narrow noprint">' + (outside ? '<p class="note">' + esc(L.coach.noBroker) + '</p>' +
        '<a class="btn big" href="' + C.TMO_URL + '" target="_blank" rel="noopener">Open TrackMyOptions</a>' +
        '<button class="btn big" data-a="logged">I logged my trades</button><button class="btn ghost" data-a="journal">Use my in-game Journal instead</button>'
        : '<button class="btn big" data-a="journal">I reviewed my trades</button>') +
      '<button class="btn alt" data-a="print">Print</button></div>', {
      copy(b) {
        const txt = cardText(list[Number(b.dataset.i)]);
        try { navigator.clipboard.writeText(txt).then(() => toast('Copied!'), () => toast('Copy did not work. Try Print.')); } catch (e) { toast('Copy did not work. Try Print.'); }
      },
      print() { window.print(); },
      logged() { reflect(3); }, journal() { reflect(2); }
    }, { penny: 'Look at each card. What happened, and why?' });
    const gate = () => show('<div class="card narrow"><h2>Grown-up check</h2><p class="big">Grown-up: type the answer to 7 × 8.</p>' +
      '<input id="gate" class="bigin" inputmode="numeric" maxlength="3" autocomplete="off">' +
      '<div class="row"><button class="btn" data-a="ok">Unlock</button><button class="btn ghost" data-a="skip">Skip. Use my in-game Journal</button></div></div>', {
      ok() { if (document.getElementById('gate').value.trim() === '56') cards(true); else toast('Not quite. Ask a grown-up.'); },
      skip() { cards(false); }
    });
    show('<div class="card narrow"><div class="pic">🧑‍💼</div><h1>Practice Like a Pro</h1><p class="big">' + esc(TMO ? L.coach.proGrownup : L.coach.pro) + '</p>' +
      '<button class="btn big" data-a="ok">' + (TMO ? 'A grown-up is here' : 'Show my Trade Cards') + '</button>' +
      (TMO ? '<button class="btn ghost" data-a="skip">Skip. Use my in-game Journal</button>' : '') + '</div>',
      { ok() { if (TMO) gate(); else cards(false); }, skip() { cards(false); } });
  };

  // 17. Trophy room
  V.trophy = () => {
    const xp = S.player.xp, next = G.RANKS.find((r) => r[1] > xp);
    show('<h1>🏆 Trophy Room</h1><div class="card"><h2>Rank: ' + S.player.rank + ' · ' + xp + ' XP</h2>' +
      '<p>' + (next ? (next[1] - xp) + ' XP to reach ' + next[0] + '.' : 'Top rank!') + '</p>' +
      '<div class="ranks">' + G.RANKS.map((r) => '<span class="' + (xp >= r[1] ? 'on' : '') + '">' + r[0] + '<small>' + r[1] + ' XP</small></span>').join('') + '</div></div>' +
      '<div class="card"><h2>Badges</h2><div class="badges">' + Object.keys(L.badges).map((k) => {
        const b = L.badges[k], on = S.badges.includes(k);
        return '<div class="badge' + (on ? ' on' : '') + '"><span>' + (on ? b.pic : '🔒') + '</span><b>' + esc(b.name) + '</b><small>' + esc(b.desc) + '</small></div>';
      }).join('') + '</div></div>' +
      '<div class="card"><h2>Past seasons</h2>' + (S.pastSeasons.length ? '<table><tr><th>Season</th><th>Ended at</th><th>Growth</th><th>Stars</th><th>Score</th></tr>' +
        S.pastSeasons.map((p) => '<tr><td>' + p.number + '</td><td>' + fm(p.final) + '</td><td>' + p.growth + '</td><td>' + p.stars + '</td><td><b>' + p.score + '</b></td></tr>').join('') + '</table>'
        : '<p class="note">Finish a season to see it here.</p>') + '</div>' +
      '<button class="btn ghost" data-a="back">← Back</button>', { back() { go(backTo || 'map'); } });
  };

  // 18. Glossary
  V.glossary = () => {
    show('<h1>📖 Glossary</h1><div class="gloss">' + L.glossary.map((g) => '<div class="card"><span class="emo big">' + g.pic + '</span><div><b>' + esc(g.term) + '</b><p>' + esc(g.def) + '</p></div></div>').join('') + '</div>' +
      '<button class="btn ghost" data-a="back">← Back</button>', { back() { go(backTo || 'home'); } });
  };

  // 6. Grown-ups page
  V.grownups = () => {
    show('<div class="card narrow"><h1>For grown-ups</h1><h2>What the game teaches</h2><ul>' + L.grownups.teaches.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
      '<h2>Safety</h2><ul>' + L.grownups.note.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
      '<div class="row"><button class="btn alt" data-a="reset">Reset progress</button><button class="btn" data-a="back">Back</button></div></div>', {
      reset() {
        modal('<h2>Erase the saved game on this device?</h2><div class="row"><button class="btn" data-m="y">Yes, erase it</button><button class="btn alt" data-m="n">No</button></div>',
          { y() { G.clear(); closeModal(); toast('Progress erased.'); go('title'); }, n: closeModal });
      },
      back() { go('title'); }
    }, { bar: false });
  };

  // ---------- start ----------
  // Fast-testing hooks: ?seed=123 ?level=5 ?week=11 ?debug=1 (test runs are not saved)
  function boot() {
    const seed = parseInt(params.get('seed'), 10), level = parseInt(params.get('level'), 10), week = parseInt(params.get('week'), 10);
    const s = G.newState(seed > 0 ? seed : undefined);
    if (level >= 1) G.jumpToLevel(s, level);
    if (week > 1) { if (!s.tutorialDone) G.jumpToLevel(s, 1); G.skipToWeek(s, week); s.lvl = { weeks: 0, flags: {} }; s.stars = 0; s.habits = { div: 0, opt: 0, cash: 0, journal: 0, predict: 0 }; }
    return s;
  }
  const testing = ['seed', 'level', 'week'].some((k) => params.has(k));
  if (testing) {
    G.setPersist(false);
    S = boot(); G.save(S);
    if (S.tutorialDone) route(); else go('title');
  } else go('title');
})();
