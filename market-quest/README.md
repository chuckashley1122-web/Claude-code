# Market Quest

A stock and options learning game for ages 10+. Pretend money, made-up companies, no accounts, no backend.
Built from the "Market Quest: Stock & Options Game Spec" (plain HTML/JS first playable, spec section 9, option B).

## Play

Open `index.html` in a browser, or host the folder on any static host.
To get one file you can email or double-click: `node build.js` (writes `dist/market-quest.html`).

## Test

    node tests/run.js

Covers the six worked-example numbers ($24, $12, $40, $36, -$56, +$24), cash never negative,
Risk Guard blocking at 20.01%, and expired tickets settling once.

Fast-testing hooks (runs with these are not saved): `?seed=123` `?level=5` `?week=11` `?debug=1`

## Files

- `data/companies.js`, `data/news.js`, `data/lessons.js` – companies, 62 news cards, all on-screen copy
- `js/options.js` – premium + settlement
- `js/market.js` – seeded price engine
- `js/game.js` – state, weekly loop, rules, save
- `js/ui.js` – screens and tutorial

## TrackMyOptions step

Off by default (`TMO_ENABLED` in `js/game.js`) until the [CONFIRM] items in spec section 10.1 are checked.
While off, the review uses the in-game Journal (spec 5.5). Preview the outside-link flow with `?tmo=1`.
