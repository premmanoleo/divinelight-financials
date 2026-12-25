/* The page's health engine against answers calculated by Excel from the tracker workbook itself. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const H = require("../js/health.js");
const file = process.env.EXCEL_FIXTURE || path.join(__dirname, "excel-expected.json");
const months = "BCDEFGHIJKLM".split("");
const C = "Cash Flow Tracker", N = "Non-recurring expenses", A = "Assets";
const range = (cells, c, a, b) => { const o = []; for (let i = a; i <= b; i++) o.push(cells[c + i]); return o; };

function toInput(x) {
  const c = x[C] || {}, n = x[N] || {}, a = x[A] || {};
  return {
    income: [...range(c, "B", 3, 6), c.B9], pfSelf: c.B7, pfSpouse: c.B8,
    investments: range(c, "E", 5, 9), essential: range(c, "B", 14, 26), leisure: range(c, "E", 14, 27), loans: range(c, "H", 14, 27),
    nonRecurring: Array.from({ length: 19 }, (_, i) => months.map(m => n[m + (i + 2)])),
    immovable: range(a, "C", 2, 10), fixedIncome: range(a, "F", 2, 10), mutualFunds: range(a, "I", 2, 10), sumAssured: range(a, "M", 2, 10)
  };
}
for (const s of JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""))) {
  test("matches Excel: " + s.name, () => {
    const r = H.compute(toInput(s.cells)), c = s.expected[C], n = s.expected[N], a = s.expected[A];
    let count = 0;
    const same = (mine, excel, where) => {
      count++;
      if (excel === "#DIV/0!") return assert.strictEqual(mine, null, where);
      assert.ok(typeof mine === "number" && Math.abs(mine - (excel || 0)) < 1e-6 * Math.max(1, Math.abs(excel)), `${where}: page ${mine}, Excel ${excel}`);
    };
    const map = { B10: r.income, E10: r.investments, H10: r.expenses, J10: r.surplus, J14: r.ieRatio, B27: r.monthlyBudget, B28: r.essential, E28: r.leisure, H28: r.loans, N7: r.total };
    for (const k in map) same(map[k], c[k], k);
    ["investments", "essential", "leisure", "loans", "surplus"].forEach((k, i) => { same(r.amounts[k], c["N" + (i + 2)], "N" + (i + 2)); same(r.shares[k], c["O" + (i + 2)], "O" + (i + 2)); });
    same(r.monthlyBudget, n.B25, "NRE B25");
    months.forEach((m, i) => { same(r.monthTotals[i], n[m + 21], m + 21); same(r.netSave[i], n[m + 22], m + 22); same(r.balance[i], n[m + 23], m + 23); });
    same(r.immovable, a.C11, "Assets C11"); same(r.mutualFunds, a.I11, "Assets I11"); same(r.sumAssured, a.M11, "Assets M11");
    assert.strictEqual(count, 60);
  });
}
test("fixed income is added up although the workbook's F11 is a typed-in 0", () => {
  assert.strictEqual(H.compute({ fixedIncome: [100, 250] }).fixedIncome, 350);
});
test("guide checks: limits, blanks and overall result", () => {
  const guide = { surplus: [10, 0], saving: [20, 10], emi: [30, 40], leisure: [20, 30], emergency: [6, 3], cover: [10, 5] };
  const r = H.compute({ income: [100000], essential: [40000], leisure: [20000], loans: [30000] });
  const by = Object.fromEntries(H.checks(r, guide, { readyMoney: 210000 }).map(c => [c.id, c]));
  assert.deepStrictEqual(Object.values(by).map(c => c.status), ["good", "watch", "good", "good", "watch", "empty"]);
  assert.strictEqual(H.overall(Object.values(by)), "watch");
  assert.strictEqual(H.overall(H.checks(H.compute({}), guide)), "empty");
  const over = H.compute({ income: [50000], essential: [60000] });
  assert.strictEqual(H.checks(over, guide)[0].status, "act");
});
