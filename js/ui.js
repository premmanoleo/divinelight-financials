/* Small helpers shared by the calculators and the Finance Health page. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  function add(el, kids) { for (const k of kids.flat(Infinity)) if (k != null && k !== false) el.append(k.nodeType ? k : String(k)); return el; }
  function attrs(el, a) { for (const k in a || {}) { const v = a[k]; if (k.startsWith("on")) el.addEventListener(k.slice(2), v); else if (v !== false && v != null) el.setAttribute(k, v === true ? "" : v); } return el; }
  const h = (tag, a, ...kids) => add(attrs(document.createElement(tag), a), kids);
  const s = (tag, a, ...kids) => add(attrs(document.createElementNS(NS, tag), a), kids);
  const nf = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
  const inr = v => (v == null || !isFinite(v) ? "–" : (Math.round(v) < 0 ? "−\u2060₹" : "₹") + nf.format(Math.abs(Math.round(v))));
  const short = v => { const a = Math.abs(v); const f = (x, u) => "₹" + (Math.round(x * 10) / 10).toLocaleString("en-IN") + u; return a >= 1e7 ? f(v / 1e7, " Cr") : a >= 1e5 ? f(v / 1e5, " L") : inr(v); };
  const pct = v => (v == null || !isFinite(v) ? "–" : (v * 100).toFixed(1).replace(/\.0$/, "") + "%");
  /* "1,20,000" or "₹120000" -> 120000; blank -> null; anything else -> NaN */
  const parse = t => { const c = String(t).replace(/[₹,\s]/g, ""); return c === "" ? null : /^\d*\.?\d+$|^\d+\.$/.test(c) ? Number(c) : NaN; };
  const COLORS = { investments: "#b8862b", essential: "#2a78d6", leisure: "#c2492f", loans: "#6b4fb0", surplus: "#1f9270" };

  /* parts: [{name, value, color}] ; one whole split into parts */
  function segments(parts, label) {
    const list = parts.filter(p => p.value > 0), total = list.reduce((t, p) => t + p.value, 0);
    const wrap = h("div", { class: "seg-wrap" });
    const bar = h("div", { class: "seg", role: "img", "aria-label": label + ": " + list.map(p => `${p.name} ${inr(p.value)}, ${pct(p.value / total)}`).join("; ") });
    const tip = h("div", { class: "tip", hidden: true });
    for (const p of list) {
      const share = p.value / total;
      const show = e => { tip.hidden = false; tip.textContent = `${p.name}: ${inr(p.value)} (${pct(share)})`; const b = wrap.getBoundingClientRect(), r = e.currentTarget.getBoundingClientRect(); tip.style.left = Math.min(Math.max(r.left - b.left + r.width / 2, 80), b.width - 80) + "px"; };
      bar.append(h("span", { style: `flex:${share} 1 0;background:${p.color}`, onpointerenter: show, onpointerleave: () => (tip.hidden = true) }, share >= 0.12 ? pct(share).replace(/\.\d/, "") : ""));
    }
    return add(wrap, [bar, tip, h("ul", { class: "legend" }, list.map(p => h("li", {}, h("i", { style: `background:${p.color}` }), p.name)))]);
  }

  /* series: [{name, color, values}], one value per label */
  function lines(labels, series, title, unit) {
    const small = innerWidth < 600, W = small ? 350 : 640, H = small ? 230 : 270, L = 62, R = 14, T = 14, B = 30, n = labels.length;
    const max = Math.max(1, ...series.flatMap(x => x.values)), raw = max / 4, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => v >= raw), top = Math.ceil(max / step) * step;
    const x = i => L + (n < 2 ? 0 : (i * (W - L - R)) / (n - 1)), y = v => H - B - (v / top) * (H - T - B);
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": title, class: "chart" });
    for (let v = 0; v <= top + 1e-9; v += step) svg.append(s("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "grid" }), s("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, short(v)));
    const every = Math.max(1, Math.ceil(n / (small ? 5 : 7)));
    labels.forEach((t, i) => { if (i === n - 1 || (i % every === 0 && n - 1 - i >= every * 0.6)) svg.append(s("text", { x: x(i), y: H - 8, "text-anchor": i === n - 1 ? "end" : i ? "middle" : "start" }, t)); });
    for (const q of series) {
      const d = q.values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
      if (series.length === 1 || q.fill) svg.append(s("path", { d: `${d}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`, fill: q.color, opacity: 0.1 }));
      svg.append(s("path", { d, fill: "none", stroke: q.color, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }), s("circle", { cx: x(n - 1), cy: y(q.values[n - 1]), r: 4, fill: q.color, stroke: "#fff", "stroke-width": 2 }));
    }
    const cross = s("line", { y1: T, y2: H - B, class: "cross", visibility: "hidden" }), tip = h("div", { class: "tip", hidden: true });
    svg.append(cross);
    const wrap = h("div", { class: "chart-wrap" }, svg, tip);
    wrap.addEventListener("pointermove", e => {
      const b = svg.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((((e.clientX - b.left) / b.width) * W - L) / ((W - L - R) / Math.max(1, n - 1)))));
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.setAttribute("visibility", "visible");
      tip.hidden = false; tip.textContent = `${unit || "Year"} ${labels[i]}: ` + series.map(q => `${q.name} ${inr(q.values[i])}`).join(" · ");
      tip.style.left = Math.min(Math.max((x(i) / W) * b.width, 110), Math.max(110, b.width - 110)) + "px";
    });
    wrap.addEventListener("pointerleave", () => { tip.hidden = true; cross.setAttribute("visibility", "hidden"); });
    const out = h("div", {}, h("p", { class: "chart-title" }, title), wrap);
    if (series.length > 1) out.append(h("ul", { class: "legend" }, series.map(q => h("li", {}, h("i", { style: `background:${q.color}` }), q.name))));
    out.append(h("details", { class: "as-table" }, h("summary", {}, "Show as a table"), table([unit || "Year", ...series.map(q => q.name)], labels.map((t, i) => [t, ...series.map(q => inr(q.values[i]))]))));
    return out;
  }
  const table = (head, body, cls) => h("div", { class: "scroll" }, h("table", { class: cls || false }, h("thead", {}, h("tr", {}, head.map(t => h("th", { scope: "col" }, t)))), h("tbody", {}, body.map(r => h("tr", {}, r.map((c, i) => h(i ? "td" : "th", i ? {} : { scope: "row" }, c)))))));
  window.UI = { h, inr, short, pct, parse, segments, lines, table, COLORS };
})();
