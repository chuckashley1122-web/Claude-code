// Options math: premium + settlement (spec section 4.3 / 9.5).
(function (root) {
  'use strict';
  const MQ = root.MQ = root.MQ || {};
  const JUMP = { low: 0.5, lowmed: 0.75, med: 1.0, high: 1.5 };
  const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  function intrinsic(type, price, strike) {
    return type === 'call' ? Math.max(0, price - strike) : Math.max(0, strike - price);
  }
  function timeValue(price, weeksLeft, jump) {
    return price * JUMP[jump] * Math.max(0, weeksLeft) * 0.02;
  }
  // Premium per share.
  function premium(type, price, strike, weeksLeft, jump) {
    return r2(intrinsic(type, price, strike) + timeValue(price, weeksLeft, jump));
  }
  // 1 mini-contract = 10 shares.
  const contractValue = (perShare) => r2(perShare * 10);

  // Value of a held ticket right now. At expiration (weeksLeft 0) this is intrinsic x 10.
  function ticketValue(opt, price, jump) {
    return r2(contractValue(premium(opt.type, price, opt.strike, opt.weeksLeft, jump)) * (opt.qty || 1));
  }
  // Three strikes: about 10% below, at, and 10% above the price (whole dollars).
  function strikes(price) {
    const at = Math.max(1, Math.round(price));
    let lo = Math.round(price * 0.9), hi = Math.round(price * 1.1);
    if (lo >= at) lo = at - 1;
    if (hi <= at) hi = at + 1;
    return [lo, at, hi].filter((s) => s >= 1);
  }
  // 2, 4 or 6 weeks, limited to the weeks left in the season.
  function expirations(weeksRemaining) {
    const e = [2, 4, 6].filter((w) => w <= weeksRemaining);
    return e.length ? e : [Math.max(1, weeksRemaining)];
  }

  Object.assign(MQ, { JUMP, r2, intrinsic, timeValue, premium, contractValue, ticketValue, strikes, expirations });
})(typeof window !== 'undefined' ? window : globalThis);
