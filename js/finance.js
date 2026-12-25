/* Calculator formulas. Rates are yearly percentages; a monthly rate is the yearly rate / 12. */
(function (root) {
  "use strict";
  const P = Math.pow;
  const sipValue = (m, rate, years) => {
    const i = rate / 1200, n = Math.round(years * 12);
    return i === 0 ? m * n : m * ((P(1 + i, n) - 1) / i) * (1 + i); // paid at the start of each month
  };
  const lumpsum = (p, rate, years) => p * P(1 + rate / 100, years);
  const emi = (loan, rate, years) => {
    const i = rate / 1200, n = Math.round(years * 12);
    if (n <= 0) return loan;
    return i === 0 ? loan / n : (loan * i * P(1 + i, n)) / (P(1 + i, n) - 1);
  };
  function loanSchedule(loan, rate, years) {
    const pay = emi(loan, rate, years), n = Math.round(years * 12), i = rate / 1200;
    let bal = loan, interest = 0; const rowsOut = [];
    for (let k = 1; k <= n; k++) {
      const it = bal * i; interest += it; bal = Math.max(0, bal - (pay - it));
      if (k % 12 === 0 || k === n) rowsOut.push({ year: Math.ceil(k / 12), balance: k === n ? 0 : bal, interest });
    }
    return { emi: pay, interest, total: loan + interest, rows: rowsOut };
  }
  /* A goal costing `today` now, reached in `years`. */
  function goal(today, years, inflation, rate, saved) {
    const future = lumpsum(today, inflation, years), fromSaved = lumpsum(saved || 0, rate, years);
    const gap = Math.max(0, future - fromSaved);
    return { future, fromSaved, gap,
      sip: years > 0 ? gap / sipValue(1, rate, years) : gap,
      lump: gap / P(1 + rate / 100, years) };
  }
  /* Present value of `years` yearly payments, first one today, rising with inflation. */
  function risingAnnuity(first, years, inflation, rate) {
    const g = (1 + inflation / 100) / (1 + rate / 100);
    return Math.abs(g - 1) < 1e-12 ? first * years : (first * (1 - P(g, years))) / (1 - g);
  }
  function retirement(o) {
    const wait = o.retireAge - o.age, spendYears = o.lifeAge - o.retireAge;
    const monthlyThen = lumpsum(o.monthly, o.inflation, wait);
    const corpus = risingAnnuity(monthlyThen * 12, spendYears, o.inflation, o.after);
    const fromSaved = lumpsum(o.saved, o.before, wait), gap = Math.max(0, corpus - fromSaved);
    return { monthlyThen, corpus, fromSaved, gap, sip: gap / sipValue(1, o.before, wait) };
  }
  function lifeCover(o) {
    const living = risingAnnuity(o.monthly * 12, o.years, o.inflation, o.rate);
    const need = living + o.loans + o.goals;
    return { living, need, cover: Math.max(0, need - o.saved - o.existing) };
  }

  /* Income tax, resident individual, salary / ordinary income only. FY 2026-27 rates
     (slabs unchanged from FY 2025-26). Not covered: capital gains, other special-rate income. */
  const NEW = [[400000, 0], [800000, 5], [1200000, 10], [1600000, 15], [2000000, 20], [2400000, 25], [Infinity, 30]];
  const OLD = { below60: 250000, senior: 300000, superSenior: 500000 };
  const bySlab = (x, slabs) => {
    let t = 0, from = 0;
    for (const [to, r] of slabs) { if (x > from) t += ((Math.min(x, to) - from) * r) / 100; from = to; }
    return t;
  };
  const oldSlabs = age => {
    const free = OLD[age] || OLD.below60;
    return free >= 500000 ? [[500000, 0], [1000000, 20], [Infinity, 30]]
      : [[free, 0], [500000, 5], [1000000, 20], [Infinity, 30]];
  };
  function withSurcharge(x, tax, slabs, isNew) {
    const steps = [[5000000, 10], [10000000, 15], [20000000, 25]];
    if (!isNew) steps.push([50000000, 37]);
    let rate = 0, prev = 0, at = 0;
    for (const [lim, r] of steps) if (x > lim) { prev = rate; rate = r; at = lim; }
    if (!rate) return tax;
    const full = tax * (1 + rate / 100);
    const cap = bySlab(at, slabs) * (1 + prev / 100) + (x - at); // marginal relief
    return Math.min(full, cap);
  }
  function tax(o) {
    const salaried = o.salaried !== false;
    const round10 = v => Math.round(Math.max(0, v) / 10) * 10;
    const xn = round10(o.income - (salaried ? 75000 : 0));
    let tn = bySlab(xn, NEW);
    if (xn <= 1200000) tn = 0; else tn = Math.min(tn, xn - 1200000); // rebate, with marginal relief
    tn = withSurcharge(xn, tn, NEW, true);
    const xo = round10(o.income - (salaried ? 50000 : 0) - (o.deductions || 0)), slabs = oldSlabs(o.age);
    let to = xo <= 500000 ? 0 : bySlab(xo, slabs);
    to = withSurcharge(xo, to, slabs, false);
    const cess = v => Math.round(v * 1.04);
    return { newTaxable: xn, oldTaxable: xo, newTax: cess(tn), oldTax: cess(to) };
  }
  const api = { sipValue, lumpsum, emi, loanSchedule, goal, risingAnnuity, retirement, lifeCover, tax };
  if (typeof module !== "undefined") module.exports = api; else root.Finance = api;
})(this);
