/* The eleven calculators: each lists its inputs and turns them into a result. */
(function () {
  "use strict";
  const { h, inr, short, parse, lines, table, segments, COLORS } = UI, F = Finance;
  const DATA = JSON.parse(document.getElementById("fund-data").textContent), FUNDS = DATA.funds;
  const mark = t => (DATA.confirmed ? t : h("mark", { class: "todo" }, t));
  const INV = COLORS.essential, VAL = COLORS.investments;
  const rs = (id, label, v, max, min) => ({ id, label, v, min: min || 0, max, pre: "₹" });
  const pc = (id, label, v, max) => ({ id, label, v, min: 0, max: max || 30, post: "% a year" });
  const yr = (id, label, v, max, min) => ({ id, label, v, min: min == null ? 1 : min, max, post: "years", whole: true });
  const upTo = n => Array.from({ length: n + 1 }, (_, i) => i);
  const growth = (years, invested, value) => lines(upTo(years).map(String), [{ name: "Amount put in", color: INV, values: upTo(years).map(invested) }, { name: "Estimated value", color: VAL, values: upTo(years).map(value), fill: true }], "How it could grow");
  const goalCalc = (what, cost, years, infl) => ({
    fields: [rs("today", `Cost of ${what} today`, cost, 1e9, 1), yr("years", "Years to go", years, 40), pc("infl", "Yearly rise in cost", infl), pc("rate", "Expected return", 11), rs("saved", "Already saved for this", 100000, 1e9)],
    run: v => { const g = F.goal(v.today, v.years, v.infl, v.rate, v.saved); return { label: "Monthly SIP needed", main: g.sip, rows: [[`Cost in ${v.years} years`, g.future], ["Your savings by then", g.fromSaved], ["Still to be built", g.gap], ["Or invest once, today", g.lump]], chart: growth(v.years, y => v.saved + g.sip * 12 * y, y => F.lumpsum(v.saved, v.rate, y) + F.sipValue(g.sip, v.rate, y)), note: g.gap ? "" : "Your present savings already cover this goal on these assumptions." }; }
  });
  const CALCS = [
    { id: "sip", name: "SIP Calculator", intro: "See what a fixed monthly investment could become.",
      fields: [rs("m", "Monthly investment", 10000, 1e7, 1), pc("rate", "Expected return", 12), yr("years", "Investing for", 15, 50)],
      run: v => { const t = F.sipValue(v.m, v.rate, v.years), p = v.m * 12 * v.years; return { label: "Estimated value", main: t, rows: [["Amount put in", p], ["Estimated growth", t - p]], chart: growth(v.years, y => v.m * 12 * y, y => F.sipValue(v.m, v.rate, y)) }; } },
    { id: "lumpsum", name: "Lumpsum Calculator", intro: "See what a one-time investment could become.",
      fields: [rs("p", "One-time investment", 500000, 1e10, 1), pc("rate", "Expected return", 12), yr("years", "Investing for", 10, 50)],
      run: v => { const t = F.lumpsum(v.p, v.rate, v.years); return { label: "Estimated value", main: t, rows: [["Amount put in", v.p], ["Estimated growth", t - v.p]], chart: growth(v.years, () => v.p, y => F.lumpsum(v.p, v.rate, y)) }; } },
    { id: "retirement", name: "Retirement Corpus Calculator", intro: "Find the amount you would need on the day you stop working, and the monthly saving that gets you there.",
      fields: [yr("age", "Your age now", 35, 80, 18), yr("retireAge", "Age you want to retire", 60, 85, 19), yr("lifeAge", "Plan until age", 85, 110, 20), rs("monthly", "Monthly expenses today", 50000, 1e8, 1), pc("inflation", "Yearly rise in prices", 6), pc("before", "Return before retiring", 11), pc("after", "Return after retiring", 7), rs("saved", "Already saved for retirement", 500000, 1e10)],
      check: v => (v.retireAge <= v.age ? ["retireAge", "This must be more than your age now."] : v.lifeAge <= v.retireAge ? ["lifeAge", "This must be more than your retirement age."] : null),
      run: v => { const r = F.retirement(v), w = v.retireAge - v.age; return { label: "Amount needed at retirement", main: r.corpus, rows: [["Monthly SIP needed", r.sip], ["Monthly expenses when you retire", r.monthlyThen], ["Your savings by then", r.fromSaved], ["Still to be built", r.gap]], chart: growth(w, y => v.saved + r.sip * 12 * y, y => F.lumpsum(v.saved, v.before, y) + F.sipValue(r.sip, v.before, y)) }; } },
    { id: "life-insurance", name: "Life Insurance Calculator", intro: "Estimate the cover your family would need if your income stopped.",
      fields: [rs("monthly", "Family's monthly expenses", 40000, 1e8, 1), yr("years", "Years they need support", 20, 60), pc("inflation", "Yearly rise in prices", 6), pc("rate", "Return on the payout", 7), rs("loans", "Loans to clear", 2500000, 1e10), rs("goals", "Goals to protect, such as education", 2000000, 1e10), rs("saved", "Savings and investments", 1000000, 1e10), rs("existing", "Life cover you already have", 2500000, 1e10)],
      run: v => { const r = F.lifeCover(v); return { label: "Additional cover to consider", main: r.cover, rows: [["To support the family", r.living], ["Loans and goals", v.loans + v.goals], ["Less savings", -v.saved], ["Less existing cover", -v.existing]], chart: h("div", {}, h("p", { class: "chart-title" }, "What the total need is made of"), segments([{ name: "Family support", value: r.living, color: VAL }, { name: "Loans", value: v.loans, color: INV }, { name: "Goals", value: v.goals, color: COLORS.leisure }], "Total need")) }; } },
    { id: "tax", name: "TAX Calculator", intro: "Compare the old and new income-tax regimes for FY 2026-27.",
      fields: [rs("income", "Yearly income before deductions", 1500000, 1e10), { id: "salaried", label: "Type of income", options: [["yes", "Salary or pension"], ["no", "Other income"]] }, { id: "age", label: "Age group", options: [["below60", "Below 60"], ["senior", "60 to 79"], ["superSenior", "80 or above"]] }, rs("deductions", "Old-regime deductions (80C, 80D, HRA, home loan interest)", 200000, 1e9)],
      run: v => { const t = F.tax({ income: v.income, age: v.age, deductions: v.deductions, salaried: v.salaried === "yes" }), d = Math.abs(t.newTax - t.oldTax);
        const max = Math.max(t.newTax, t.oldTax, 1), bar = (n, x, c) => h("div", { class: "bar-row" }, h("span", {}, n), h("span", { class: "bar-track" }, h("i", { style: `width:${(x / max) * 100}%;background:${c}` })), h("b", {}, inr(x)));
        return { label: d === 0 ? "Both regimes cost the same" : `The ${t.newTax < t.oldTax ? "new" : "old"} regime costs less by`, main: d, rows: [["Taxable income, new regime", t.newTaxable], ["Taxable income, old regime", t.oldTaxable]], chart: h("div", {}, h("p", { class: "chart-title" }, "Tax for the year, with cess"), bar("New regime", t.newTax, VAL), bar("Old regime", t.oldTax, INV)), note: "For resident individuals with salary or other ordinary income. Capital gains and special-rate income are not covered. Confirm the figures with a tax professional before filing." }; } },
    Object.assign({ id: "marriage", name: "Marriage Expense Calculator", intro: "Plan for a wedding, with rising costs built in." }, goalCalc("the wedding", 1500000, 12, 7)),
    Object.assign({ id: "education", name: "Education Cost Calculator", intro: "Plan for college fees, which often rise faster than other prices." }, goalCalc("the course", 2000000, 10, 9)),
    { id: "home-loan", name: "Home Loan Calculator", intro: "See your EMI, the total interest and how the loan falls year by year.",
      fields: [rs("loan", "Loan amount", 5000000, 1e10, 1), pc("rate", "Interest rate", 8.5), yr("years", "Loan period", 20, 40)],
      run: v => { const r = F.loanSchedule(v.loan, v.rate, v.years); return { label: "Monthly EMI", main: r.emi, rows: [["Total interest", r.interest], ["Total you repay", r.total]], chart: lines(upTo(v.years).map(String), [{ name: "Loan still to pay", color: INV, values: [v.loan, ...r.rows.map(x => x.balance)] }], "Loan still to pay") }; } },
    { id: "car", name: "Car Purchase Calculator", intro: "Compare buying now on a loan with saving first and paying in full.",
      fields: [rs("price", "Car price today", 1200000, 1e9, 1), rs("down", "Down payment", 240000, 1e9), pc("rate", "Car loan interest", 9.5), yr("years", "Loan period, or years you would save", 5, 10), pc("infl", "Yearly rise in car price", 5), pc("ret", "Return on your savings", 8)],
      check: v => (v.down > v.price ? ["down", "This cannot be more than the car price."] : null),
      run: v => { const r = F.loanSchedule(v.price - v.down, v.rate, v.years), g = F.goal(v.price, v.years, v.infl, v.ret, v.down); return { label: "Monthly EMI if you buy now", main: r.emi, rows: [["Total interest on the loan", r.interest], ["Total cost with the loan", v.down + r.total], [`Car price in ${v.years} years`, g.future], ["Monthly saving to buy it without a loan", g.sip]], chart: lines(upTo(v.years).map(String), [{ name: "Loan still to pay", color: INV, values: [v.price - v.down, ...r.rows.map(x => x.balance)] }], "Loan still to pay") }; } },
    { id: "sip-performance", name: "SIP Performance", intro: "See how a monthly investment would have done at a fund's past yearly return.",
      fields: [{ id: "fund", label: "Fund", options: FUNDS.map((f, i) => [String(i), f[0]]) }, rs("m", "Monthly investment", 10000, 1e7, 1), { id: "years", label: "Period", options: [["1", "1 year"], ["3", "3 years"], ["5", "5 years"]] }],
      run: v => { const f = FUNDS[+v.fund], y = +v.years, rate = f[{ 1: 2, 3: 3, 5: 4 }[y]], t = F.sipValue(v.m, rate, y), p = v.m * 12 * y; return { label: "Value at the end", main: t, sample: true, rows: [["Fund's yearly return", mark(rate + "%")], ["Amount put in", p], ["Growth", t - p]], chart: growth(y, k => v.m * 12 * k, k => F.sipValue(v.m, rate, k)), note: DATA.confirmed ? "Uses the fund's yearly return as a steady rate. Past performance does not guarantee future returns." : mark("These funds and returns are samples, not real ones. Real fund data will replace them.") }; } },
    { id: "fund-performance", name: "Fund Performance", intro: "Compare funds by category.",
      fields: [{ id: "cat", label: "Category", options: [["", "All categories"], ...[...new Set(FUNDS.map(f => f[1]))].map(c => [c, c])] }],
      run: v => ({ custom: h("div", {}, table(["Fund", "Category", "1 year", "3 years", "5 years"], FUNDS.filter(f => !v.cat || f[1] === v.cat).map(f => [mark(f[0]), f[1], ...f.slice(2).map(x => mark(x + "%"))])), h("p", { class: "note" }, DATA.confirmed ? "Yearly returns. Past performance does not guarantee future returns." : mark("These funds and returns are samples, not real ones. Real fund data will replace them."))) }) }
  ];

  const tiles = [...document.querySelectorAll("[data-calc]")], panel = document.getElementById("calc-panel");
  function open(id, move) {
    const c = CALCS.find(x => x.id === id) || CALCS[0], state = {}, inputs = {}, errs = {};
    tiles.forEach(t => (t.dataset.calc === c.id ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")));
    const result = h("div", { class: "calc-result", "aria-live": "polite" });
    const form = h("form", { class: "calc-form", novalidate: true, onsubmit: e => e.preventDefault() }, c.fields.map(f => {
      const key = "f-" + f.id; let el;
      errs[f.id] = h("span", { class: "err", id: key + "-e" });
      if (f.options) el = h("select", { id: key, onchange: update }, f.options.map(o => h("option", { value: o[0] }, o[1])));
      else el = h("input", { id: key, type: "text", inputmode: f.whole ? "numeric" : "decimal", autocomplete: "off", value: f.pre ? f.v.toLocaleString("en-IN") : f.v, "aria-describedby": key + "-e", oninput: update, onblur: e => { const n = parse(e.target.value); if (f.pre && n > 0) e.target.value = n.toLocaleString("en-IN"); } });
      inputs[f.id] = el;
      return h("div", { class: "field" }, h("label", { for: key }, f.label), f.options ? el : h("span", { class: "money" }, f.pre && h("span", {}, f.pre), el, f.post && h("span", {}, f.post)), errs[f.id]);
    }));
    function update() {
      let bad = false; const fail = (id2, m) => { errs[id2].textContent = m; inputs[id2].setAttribute("aria-invalid", "true"); bad = true; };
      for (const f of c.fields) {
        const el = inputs[f.id]; errs[f.id].textContent = ""; el.removeAttribute("aria-invalid");
        if (f.options) { state[f.id] = el.value; continue; }
        const n = parse(el.value), v = n === null && !f.min ? 0 : n;
        if (v === null || Number.isNaN(v)) fail(f.id, "Enter a number.");
        else if (v < f.min || v > f.max) fail(f.id, `Enter a number from ${f.min.toLocaleString("en-IN")} to ${f.max.toLocaleString("en-IN")}.`);
        else if (f.whole && v % 1) fail(f.id, "Enter whole years.");
        else state[f.id] = v;
      }
      if (!bad && c.check) { const m = c.check(state); if (m) fail(m[0], m[1]); }
      if (bad) return result.replaceChildren(h("p", { class: "note" }, "Correct the marked box to see the result."));
      const r = c.run(state);
      if (r.custom) return result.replaceChildren(r.custom);
      result.replaceChildren(h("p", { class: "res-label" }, r.label), h("p", { class: "res-main" + (r.sample && !DATA.confirmed ? " todo" : "") }, inr(r.main)),
        h("dl", { class: "res-rows" }, r.rows.map(x => h("div", {}, h("dt", {}, x[0]), h("dd", {}, typeof x[1] === "number" ? inr(x[1]) : x[1])))), r.chart || "", r.note ? h("p", { class: "note" }, r.note) : "");
    }
    panel.className = "calc-panel" + (c.id === "fund-performance" ? " wide" : "");
    panel.replaceChildren(h("header", {}, h("h2", { id: "calc-title", tabindex: "-1" }, c.name), h("p", {}, c.intro)), form, result);
    update();
    if (move) { panel.scrollIntoView({ behavior: "instant" }); document.getElementById("calc-title").focus({ preventScroll: true }); }
  }
  window.addEventListener("hashchange", () => open(location.hash.slice(1), true));
  open(location.hash.slice(1), !!location.hash);
})();
