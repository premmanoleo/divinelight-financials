/* The Finance Health page: forms on the left, live results on the right. Figures stay in this browser. */
(function () {
  "use strict";
  const { h, inr, pct, parse, segments, table, lines, COLORS } = UI;
  const GUIDE = JSON.parse(document.getElementById("guide-data").textContent);
  const KEY = "divinelight-finance-health", MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const row = (name, own) => ({ name, v: "", own: !!own });
  const blank = () => ({
    income: ["Salary – self", "Salary – spouse", "House rent received", "Business income"].map(n => row(n)),
    pf: ["PF – self", "PF – spouse"].map(n => row(n)),
    investments: ["Mutual fund SIPs", "Other investments"].map(n => row(n)),
    essential: ["Rent", "Maintenance", "Petrol – car", "Petrol – bike", "Groceries", "Milk", "Internet / Wi-Fi", "TV / DTH", "Mobile recharge", "OTT app subscriptions", "Cook", "Maid", "Others"].map(n => row(n)),
    leisure: ["Eating out", "Food delivery", "Movies", "Gifts"].map(n => row(n)),
    loans: ["Home loan EMI", "Car loan EMI", "Personal loan EMI"].map(n => row(n)),
    nonRecurring: ["Children's school fees", "Car / bike insurance premium", "LIC / insurance policy premium", "Term life insurance premium", "Health insurance premium", "EB bill (if every two months)", "Car service", "Bike service", "Festival expenses", "Health check-ups / lab tests", "Travel expenses", "Gadget replacement", "Repairs / services", "Unexpected expenses"].map(n => ({ name: n, m: Array(12).fill("") })),
    immovable: ["House 1", "House 2", "Land 1"].map(n => row(n)),
    fixedIncome: ["EPF total – self", "EPF total – spouse", "VPF total", "PPF total", "Sukanya Samriddhi", "NPS", "Fixed deposits", "Recurring deposits", "Cash in bank"].map(n => row(n)),
    mutualFunds: ["Fund 1", "Fund 2", "Fund 3"].map(n => row(n, true)),
    insurance: ["Policy 1", "Policy 2"].map(n => Object.assign(row(n, true), { date: "" })),
    goals: [["Long-term goals", ["Retirement / financial independence", "Children's college – UG", "Children's college – PG", "Children's wedding", "House purchase / building", "Legacy wealth for children"]], ["Short-term goals", ["Emergency fund", "Travel (short-term)"]], ["Other goals", ["Travel (long-term)", "Dream fund (hobby)", "Happiness fund"]]]
      .map(([title, list]) => ({ title, rows: list.map(n => ({ name: n, note: "", year: "", v: "" })) }))
  });
  const sample = () => {
    const d = blank(), set = (k, o) => { for (const i in o) d[k][i].v = o[i]; };
    set("income", { 0: "1,10,000", 1: "55,000" }); set("pf", { 0: "7,000", 1: "3,500" }); set("investments", { 0: "20,000" });
    set("essential", { 1: "3,500", 2: "6,000", 4: "14,000", 5: "2,400", 6: "1,000", 8: "900", 11: "4,000", 12: "8,000" });
    set("leisure", { 0: "7,000", 1: "3,000", 2: "2,000", 3: "2,500" }); set("loans", { 0: "38,000" });
    const m = (i, o) => { for (const k in o) d.nonRecurring[i].m[k] = o[k]; };
    m(0, { 5: "45,000", 10: "45,000" }); m(1, { 2: "14,000" }); m(3, { 7: "22,000" }); m(4, { 7: "28,000" }); m(8, { 9: "30,000" }); m(10, { 4: "50,000" });
    set("immovable", { 0: "65,00,000" }); set("fixedIncome", { 0: "8,50,000", 1: "3,00,000", 3: "2,00,000", 6: "2,50,000", 8: "1,20,000" }); set("mutualFunds", { 0: "4,50,000", 1: "2,75,000" });
    Object.assign(d.insurance[0], { v: "1,00,00,000", date: "2050-08" });
    Object.assign(d.goals[0].rows[1], { note: "Child is 8 now", year: "2036", v: "20,00,000" }); Object.assign(d.goals[1].rows[0], { year: "2027", v: "6,00,000" });
    return d;
  };
  let d = blank();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Object.keys(blank()).every(k => Array.isArray(s[k]))) d = s; } catch (e) { /* unreadable saved copy: start blank */ }

  const form = document.getElementById("health-form"), out = document.getElementById("health-results"), msg = document.getElementById("health-msg"), bar = document.getElementById("health-bar");
  const val = t => { const n = parse(t); return n === null || Number.isNaN(n) ? 0 : n; };
  const vals = k => d[k].map(r => val(r.v));
  function moneyInput(get, set, label) {
    const mark = el => { const bad = Number.isNaN(parse(el.value)); if (bad) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); el.title = bad ? "Use numbers only, for example 25,000" : ""; };
    const el = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", value: get(), "aria-label": label, placeholder: "0", oninput: e => { set(e.target.value); mark(e.target); results(); }, onblur: e => { const n = parse(e.target.value); if (n) { e.target.value = n.toLocaleString("en-IN"); set(e.target.value); } } });
    mark(el); return el;
  }
  const nameInput = r => h("input", { type: "text", class: "name", value: r.name, "aria-label": "Name of this row", maxlength: 60, oninput: e => { r.name = e.target.value; results(); } });
  const addBtn = (text, make) => h("button", { type: "button", class: "add", onclick: () => { make(); draw(); } }, "+ " + text);
  const autos = {};
  const auto = (id, label) => h("div", { class: "line auto" }, h("span", {}, label), (autos[id] = h("output", {}, "₹0")));
  function group(title, key, opts) {
    opts = opts || {};
    return h("fieldset", {}, h("legend", {}, title), opts.note && h("p", { class: "note" }, opts.note),
      opts.before, d[key].map(r => h("div", { class: "line" }, r.own ? nameInput(r) : h("span", {}, r.name), h("span", { class: "money" }, h("span", {}, "₹"), moneyInput(() => r.v, v => (r.v = v), r.name)))), opts.after,
      h("div", { class: "line total" }, h("span", {}, "Total"), (autos[key] = h("output", {}, "₹0"))), addBtn("Add a row", () => d[key].push(row("New item", true))));
  }
  function months() {
    const foot = (id, label) => h("tr", {}, h("th", { scope: "row" }, label), MONTHS.map((_, i) => (autos[id + i] = h("td", {}, "₹0"))));
    return h("div", {}, h("div", { class: "scroll months", tabindex: "0", role: "region", "aria-label": "Expenses by month, scrolls sideways" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Item"), MONTHS.map(m => h("th", { scope: "col" }, m)))),
      h("tbody", {}, d.nonRecurring.map(r => h("tr", {}, h("th", { scope: "row" }, r.own ? nameInput(r) : r.name), MONTHS.map((m, i) => h("td", {}, moneyInput(() => r.m[i], v => (r.m[i] = v), `${r.name}, ${m}`)))))),
      h("tfoot", {}, foot("mt", "Total for the month"), foot("mn", "Saved, or extra spent"), foot("mb", "Balance in the bank")))),
      addBtn("Add an expense", () => d.nonRecurring.push({ name: "New expense", own: true, m: Array(12).fill("") })), auto("budget", "Set aside every month"));
  }
  function insurance() {
    return h("fieldset", {}, h("legend", {}, "Insurance"), d.insurance.map(r => h("div", { class: "line three" }, nameInput(r), h("input", { type: "month", value: r.date, "aria-label": `${r.name}, maturity date`, onchange: e => { r.date = e.target.value; } }), h("span", { class: "money" }, h("span", {}, "₹"), moneyInput(() => r.v, v => (r.v = v), `${r.name}, sum assured`)))),
      h("p", { class: "note" }, "For each policy: name, maturity date, sum assured."), h("div", { class: "line total" }, h("span", {}, "Total sum assured"), (autos.insurance = h("output", {}, "₹0"))), addBtn("Add a policy", () => d.insurance.push(Object.assign(row("New policy", true), { date: "" }))));
  }
  const goals = () => d.goals.map(g => h("fieldset", { class: "goals" }, h("legend", {}, g.title), g.rows.map(r => h("div", { class: "goal" }, r.own ? nameInput(r) : h("b", {}, r.name),
    h("input", { type: "text", value: r.note, placeholder: "Details, such as ages", "aria-label": `${r.name}, details`, maxlength: 120, oninput: e => { r.note = e.target.value; } }),
    h("input", { type: "text", inputmode: "numeric", maxlength: 4, value: r.year, placeholder: "Year", "aria-label": `${r.name}, target year`, oninput: e => { r.year = e.target.value; results(); } }),
    h("span", { class: "money" }, h("span", {}, "₹"), moneyInput(() => r.v, v => (r.v = v), `${r.name}, target amount in today's money`)))), addBtn("Add a goal", () => g.rows.push({ name: "New goal", own: true, note: "", year: "", v: "" }))));

  const STEPS = [
    ["Income and investments", () => h("div", { class: "cols" },
      h("div", {}, group("Monthly income", "income", { note: "Enter take-home pay here, and provident fund (PF) separately below.", after: d.pf.map(r => h("div", { class: "line" }, h("span", {}, r.name), h("span", { class: "money" }, h("span", {}, "₹"), moneyInput(() => r.v, v => (r.v = v), r.name)))) })),
      h("div", {}, group("Monthly investments", "investments", { note: "PF is carried over from your income.", before: [auto("pf0", "PF – self"), auto("pf1", "PF – spouse")] })))],
    ["Monthly expenses", () => h("div", { class: "cols" }, h("div", {}, group("Essential", "essential", { after: auto("budget2", "Non-recurring expenses, monthly share") })), h("div", {}, group("Leisure", "leisure"), group("Loans", "loans")))],
    ["Expenses that don't come every month", () => h("div", {}, h("p", { class: "note" }, "School fees, insurance, festivals, travel. Put each amount in the month you pay it. The page works out how much to set aside every month."), months())],
    ["Assets and insurance", () => h("div", { class: "cols" }, h("div", {}, group("Immovable assets", "immovable"), group("Mutual funds", "mutualFunds"), insurance()), h("div", {}, group("Fixed income", "fixedIncome")))],
    ["Goals", () => h("div", {}, h("p", { class: "note" }, "Give the target year and the cost in today's money. Goals are listed in your summary; they don't change the results."), goals())]
  ];
  const opened = new Set([0]);
  function draw() {
    form.replaceChildren(...STEPS.map(([title, body], i) => { const el = h("details", { class: "step", open: opened.has(i) }, h("summary", {}, h("span", { class: "step-no" }, i + 1), title), h("div", { class: "step-body" }, body())); el.addEventListener("toggle", () => (el.open ? opened.add(i) : opened.delete(i))); return el; }));
    results();
  }
  const NAMES = { investments: "Monthly investments", essential: "Essential expenses", leisure: "Leisure expenses", loans: "Loans", surplus: "Investible surplus" };
  const STATUS = { good: ["✓", "Healthy"], watch: ["!", "Keep an eye on this"], act: ["✕", "Needs attention"], empty: ["–", "Not filled in"] };
  const HEAD = { good: ["Healthy", "Every check that could be made is in the healthy range."], watch: ["Fair", "Nothing urgent, but some points are worth improving."], act: ["Needs attention", "At least one point below should be looked at first."], empty: ["Waiting for your figures", "Start with your monthly income."] };
  const FIX = { surplus: "Trim leisure spending first, then the largest essential item.", saving: "Raise your monthly investment a little each time your income rises.", emi: "Clear the costliest loan first and avoid new ones for now.", leisure: "Set one monthly limit for eating out, movies and gifts.", emergency: "Build this in the bank or a fixed deposit before adding other investments.", cover: "Use the Life Insurance Calculator to see how much more to consider." };

  function results() {
    const r = Health.compute({ income: vals("income"), pfSelf: val(d.pf[0].v), pfSpouse: val(d.pf[1].v), investments: vals("investments"), essential: vals("essential"), leisure: vals("leisure"), loans: vals("loans"), nonRecurring: d.nonRecurring.map(x => x.m.map(val)), immovable: vals("immovable"), fixedIncome: vals("fixedIncome"), mutualFunds: vals("mutualFunds"), sumAssured: vals("insurance") });
    const put = (k, v) => { if (autos[k]) autos[k].textContent = inr(v); };
    put("income", r.income); put("investments", r.investments); put("essential", r.essential); put("leisure", r.leisure); put("loans", r.loans); put("immovable", r.immovable); put("fixedIncome", r.fixedIncome); put("mutualFunds", r.mutualFunds); put("insurance", r.sumAssured); put("budget", r.monthlyBudget); put("budget2", r.monthlyBudget); put("pf0", val(d.pf[0].v)); put("pf1", val(d.pf[1].v));
    for (let i = 0; i < 12; i++) { put("mt" + i, r.monthTotals[i]); put("mn" + i, r.netSave[i]); put("mb" + i, r.balance[i]); if (autos["mn" + i]) for (const k of ["mn", "mb"]) { const x = k === "mn" ? r.netSave[i] : r.balance[i]; autos[k + i].className = x < -0.5 ? "neg" : x > 0.5 ? "pos" : ""; } }
    const filled = k => d[k].some(x => parse(x.v) !== null && !Number.isNaN(parse(x.v)));
    const ready = [d.fixedIncome[6], d.fixedIncome[8]];
    const list = Health.checks(r, GUIDE.value, { readyMoney: ready.some(x => parse(x.v) !== null) ? val(ready[0].v) + val(ready[1].v) : null, sumAssured: filled("insurance") ? r.sumAssured : null });
    const all = r.income > 0 ? Health.overall(list) : "empty";
    const fmt = c => (c.value === null ? "–" : (Math.round(c.value * 10) / 10).toLocaleString("en-IN") + c.unit);
    const limit = c => { const t = `${c.dir === "min" ? "at least" : "at most"} ${c.good}${c.unit}`; return h("small", {}, "Guide: ", GUIDE.confirmed ? t : h("mark", { class: "todo" }, t)); };
    const goalRows = d.goals.flatMap(g => g.rows).filter(x => val(x.v) > 0 || x.year);
    const over = r.surplus < -0.5;
    bar.replaceChildren(h("span", {}, over ? "Overspent each month" : "Left each month"), h("b", {}, inr(r.surplus)), h("a", { href: "#health-results" }, "See results"));
    out.replaceChildren(
      h("section", { class: "verdict " + all }, h("p", {}, "Your finance health"), h("h2", {}, HEAD[all][0]), h("p", {}, HEAD[all][1])),
      h("section", { class: "surplus" }, h("p", { class: "res-label" }, "Investible surplus each month"), h("p", { class: "res-main" }, inr(r.surplus)), h("p", { class: "note" }, over ? "Your spending and investments are more than your income." : "What is left after your investments and expenses."),
        h("dl", { class: "res-rows" }, [["Total income", r.income], ["Total investments", r.investments], ["Total expenses", r.expenses]].map(x => h("div", {}, h("dt", {}, x[0]), h("dd", {}, inr(x[1])))))),
      h("section", {}, h("h3", {}, "Spend analytics"), r.total > 0 && !over ? segments(Object.keys(NAMES).map(k => ({ name: NAMES[k], value: r.amounts[k], color: COLORS[k] })), "Where your income goes") : "",
        table(["Where it goes", "Amount", "Share of income"], [...Object.keys(NAMES).map(k => [NAMES[k], inr(r.amounts[k]), pct(r.shares[k])]), ["Total", inr(r.total), r.total ? "100%" : "–"]], "sum")),
      h("section", {}, h("h3", {}, "I/E ratio"), h("p", { class: "res-mid" }, r.ieRatio === null ? "–" : r.ieRatio.toFixed(3).replace(/0+$/, "").replace(/\.$/, "")), h("p", { class: "note" }, r.ieRatio === null ? "Investments divided by essential expenses. Add your essential expenses to see it." : `For every ₹100 of essential expenses, you invest ${inr(r.ieRatio * 100)}.`)),
      h("section", { class: "checks" }, h("h3", {}, "Health checks"), h("ul", {}, list.map(c => h("li", { class: c.status }, h("span", { class: "chip" }, h("i", { "aria-hidden": "true" }, STATUS[c.status][0]), STATUS[c.status][1]), h("b", {}, c.label), h("span", { class: "check-v" }, fmt(c)), limit(c), (c.status === "act" || c.status === "watch") && h("p", {}, FIX[c.id])))), h("p", { class: "note" }, "Percentages are of monthly income. Emergency money is your cash and fixed deposits, measured against essential expenses and EMIs. These are general guide levels, not advice for your situation.")),
      r.monthlyBudget > 0 ? h("section", {}, h("h3", {}, "Expenses that don't come every month"), h("p", { class: "note" }, `Set aside ${inr(r.monthlyBudget)} every month to cover ${inr(r.monthlyBudget * 12)} a year.` + (Math.min(...r.balance) < -0.5 ? ` Your balance would fall to ${inr(Math.min(...r.balance))} in ${MONTHS[r.balance.indexOf(Math.min(...r.balance))]}, so keep that much ready beforehand.` : "")), lines(MONTHS, [{ name: "Spent in the month", color: COLORS.essential, values: r.monthTotals }], "Spent in each month", "In")) : "",
      r.assets > 0 ? h("section", {}, h("h3", {}, "Assets"), segments([{ name: "Immovable", value: r.immovable, color: COLORS.investments }, { name: "Fixed income", value: r.fixedIncome, color: COLORS.essential }, { name: "Mutual funds", value: r.mutualFunds, color: COLORS.leisure }], "Your assets"), table(["Asset", "Value", "Share"], [["Immovable", r.immovable], ["Fixed income", r.fixedIncome], ["Mutual funds", r.mutualFunds], ["Total", r.assets]].map(x => [x[0], inr(x[1]), pct(x[1] / r.assets)]), "sum")) : "",
      goalRows.length ? h("section", {}, h("h3", {}, "Goals"), table(["Goal", "Year", "Cost today"], goalRows.map(x => [x.name, x.year || "–", inr(val(x.v))]))) : "");
  }
  const say = t => { msg.textContent = t; };
  const on = (id, fn) => document.getElementById(id).addEventListener("click", fn);
  on("h-sample", () => { if (hasFigures() && !confirm("Replace the figures on this page with sample figures?")) return; d = sample(); draw(); say("Sample figures loaded. They are made up."); });
  on("h-clear", () => { if (hasFigures() && !confirm("Clear every figure, including any saved copy on this device?")) return; d = blank(); try { localStorage.removeItem(KEY); } catch (e) { /* storage off */ } draw(); say("Cleared."); });
  on("h-save", () => { try { localStorage.setItem(KEY, JSON.stringify(d)); say("Saved in this browser. Anyone using this device can see it."); } catch (e) { say("This browser does not allow saving. Print a copy instead."); } });
  on("h-print", () => window.print());
  const hasFigures = () => JSON.stringify(d) !== JSON.stringify(blank());
  draw();
})();
