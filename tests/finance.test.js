/* Each formula is checked against a slow month-by-month simulation or a hand-worked figure. */
const test = require("node:test"), assert = require("node:assert");
const F = require("../js/finance.js");
const near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test("SIP equals month-by-month saving", () => {
  let v = 0; for (let k = 0; k < 120; k++) v = (v + 5000) * 1.01;
  near(F.sipValue(5000, 12, 10), v); near(F.sipValue(5000, 0, 10), 600000);
});
test("lumpsum", () => near(F.lumpsum(100000, 10, 3), 133100));
test("EMI clears the loan exactly", () => {
  const e = F.emi(5000000, 8.5, 20); let b = 5000000, it = 0;
  for (let k = 0; k < 240; k++) { it += b * 0.085 / 12; b = b * (1 + 0.085 / 12) - e; }
  assert.ok(Math.abs(b) < 0.01); assert.strictEqual(Math.round(e), 43391);
  const s = F.loanSchedule(5000000, 8.5, 20);
  near(s.interest, it); assert.strictEqual(s.rows.length, 20); assert.strictEqual(s.rows[19].balance, 0);
  near(F.emi(120000, 0, 1), 10000);
});
test("goal: the suggested SIP reaches the goal", () => {
  const g = F.goal(1000000, 12, 6, 11, 200000);
  near(F.sipValue(g.sip, 11, 12) + F.lumpsum(200000, 11, 12), g.future); near(F.lumpsum(g.lump, 11, 12), g.gap);
  assert.strictEqual(F.goal(100, 5, 0, 10, 1e6).sip, 0);
});
test("retirement corpus lasts exactly to the chosen age", () => {
  const o = { age: 35, retireAge: 60, lifeAge: 85, monthly: 50000, inflation: 6, before: 11, after: 7, saved: 500000 };
  const r = F.retirement(o); let pot = r.corpus, spend = 50000 * 12 * 1.06 ** 25;
  for (let y = 0; y < 25; y++) { pot = (pot - spend) * 1.07; spend *= 1.06; }
  assert.ok(Math.abs(pot) < 1); near(F.sipValue(r.sip, 11, 25) + r.fromSaved, r.corpus);
  near(F.risingAnnuity(100, 10, 6, 6), 1000);
});
test("life cover", () => {
  const r = F.lifeCover({ monthly: 10000, years: 10, inflation: 6, rate: 6, loans: 500000, goals: 300000, saved: 200000, existing: 600000 });
  near(r.living, 1200000); near(r.cover, 1200000);
});
const tax = (income, x) => F.tax(Object.assign({ income, age: "below60", deductions: 0 }, x));
test("new regime tax", () => {
  assert.strictEqual(tax(1275000).newTax, 0);                       // rebate limit + standard deduction
  assert.strictEqual(tax(1285000).newTax, 10400);                   // marginal relief: 10,000 + 4% cess
  assert.strictEqual(tax(1675000).newTax, 124800);                  // 20,000 + 40,000 + 60,000 + cess
  assert.strictEqual(tax(2475000).newTax, 312000);                  // 3,00,000 + cess
  assert.strictEqual(tax(6075000).newTax, Math.round(1380000 * 1.1 * 1.04)); // 10% surcharge
  assert.strictEqual(tax(5085000).newTax, Math.round((1080000 + 10000) * 1.04)); // surcharge marginal relief
});
test("old regime tax", () => {
  assert.strictEqual(tax(550000).oldTax, 0);
  assert.strictEqual(tax(1050000).oldTax, 117000);                  // 1,12,500 + cess
  assert.strictEqual(tax(1050000, { deductions: 150000 }).oldTax, 85800);
  assert.strictEqual(tax(1050000, { age: "senior" }).oldTax, 114400);
  assert.strictEqual(tax(1050000, { age: "superSenior" }).oldTax, 104000);
});
