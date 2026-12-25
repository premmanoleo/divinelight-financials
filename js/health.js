/* Personal Finance Health Status: the calculations.
   compute() follows the Excel tracker cell by cell; the cell names are in the comments.
   checks() is DivineLight's own addition and is NOT in the workbook. */
(function (root) {
  "use strict";
  const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
  const sum = a => (a || []).reduce((t, v) => t + num(v), 0);
  const div = (a, b) => (b === 0 ? null : a / b); // Excel shows #DIV/0!; the page shows a dash

  /* input: { income:[..], pfSelf, pfSpouse, investments:[..], essential:[..], leisure:[..],
              loans:[..], nonRecurring:[[12 months], ..],
              immovable:[..], fixedIncome:[..], mutualFunds:[..], sumAssured:[..] }
     income excludes the two PF rows, which the workbook counts as income AND as investment. */
  function compute(d) {
    const pf = num(d.pfSelf) + num(d.pfSpouse);
    const monthTotals = Array.from({ length: 12 }, (_, m) => sum((d.nonRecurring || []).map(r => r[m]))); // NRE!B21:M21
    const monthlyBudget = sum(monthTotals) / 12;              // NRE!B25
    const netSave = monthTotals.map(t => monthlyBudget - t);  // NRE!B22:M22
    let run = 0;
    const balance = netSave.map(n => (run += n));             // NRE!B23:M23

    const income = sum(d.income) + pf;                        // B10
    const investments = pf + sum(d.investments);              // E10
    const essential = sum(d.essential) + monthlyBudget;       // B28
    const leisure = sum(d.leisure);                           // E28
    const loans = sum(d.loans);                               // H28
    const expenses = essential + leisure + loans;             // H10
    const surplus = income - investments - expenses;          // J10
    const amounts = { investments, essential, leisure, loans, surplus }; // N2:N6
    const total = sum(Object.values(amounts));                // N7
    const shares = {};                                        // O2:O6
    for (const k in amounts) shares[k] = div(amounts[k], total);

    const immovable = sum(d.immovable);                       // Assets!C11
    /* Assets!F11 is a typed-in 0 in the workbook, not a SUM like its neighbours C11, I11 and M11.
       The page adds the column up, which is what the other three totals do. */
    const fixedIncome = sum(d.fixedIncome);
    const mutualFunds = sum(d.mutualFunds);                   // Assets!I11
    const sumAssured = sum(d.sumAssured);                     // Assets!M11
    const liquid = fixedIncome + mutualFunds;
    const assets = immovable + liquid;
    return {
      monthTotals, monthlyBudget, netSave, balance,
      income, investments, essential, leisure, loans, expenses, surplus,
      ieRatio: div(investments, essential),                   // J14
      amounts, total, shares,
      immovable, fixedIncome, mutualFunds, sumAssured,
      liquid, assets, immovableShare: div(immovable, assets), liquidShare: div(liquid, assets)
    };
  }

  /* Guide levels: [healthy, watch]. dir "min" = higher is better, "max" = lower is better. */
  const RULES = [
    { id: "surplus", dir: "min", unit: "%", label: "Money left each month" },
    { id: "saving", dir: "min", unit: "%", label: "Saved or available to save" },
    { id: "emi", dir: "max", unit: "%", label: "Loan EMIs" },
    { id: "leisure", dir: "max", unit: "%", label: "Leisure spending" },
    { id: "emergency", dir: "min", unit: " months", label: "Emergency money" },
    { id: "cover", dir: "min", unit: "× yearly income", label: "Life cover" }
  ];
  /* opts.readyMoney = cash in bank + fixed deposits; pass null when the visitor left it blank. */
  function checks(r, guide, opts) {
    opts = opts || {};
    const pct = v => (r.income > 0 ? (v / r.income) * 100 : null);
    const mustPay = r.essential + r.loans;
    const value = {
      surplus: pct(r.surplus),
      saving: pct(r.surplus + r.investments),
      emi: pct(r.loans),
      leisure: pct(r.leisure),
      emergency: opts.readyMoney == null || mustPay <= 0 ? null : opts.readyMoney / mustPay,
      cover: opts.sumAssured == null || r.income <= 0 ? null : opts.sumAssured / (r.income * 12)
    };
    return RULES.map(rule => {
      const v = value[rule.id], [good, watch] = guide[rule.id];
      let status = "empty";
      if (v !== null) {
        const ok = lim => (rule.dir === "min" ? v >= lim - 1e-9 : v <= lim + 1e-9);
        status = ok(good) ? "good" : ok(watch) ? "watch" : "act";
      }
      return Object.assign({}, rule, { value: v, good, watch, status });
    });
  }
  function overall(list) {
    const done = list.filter(c => c.status !== "empty");
    if (!done.length) return "empty";
    if (done.some(c => c.status === "act")) return "act";
    return done.some(c => c.status === "watch") ? "watch" : "good";
  }
  const api = { compute, checks, overall, RULES };
  if (typeof module !== "undefined") module.exports = api; else root.Health = api;
})(this);
