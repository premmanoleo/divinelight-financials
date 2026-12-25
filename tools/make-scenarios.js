/* Writes made-up inputs, addressed by workbook cell, for tools/excel-expected.ps1 to put through Excel. */
const col = (c, a, b) => Array.from({ length: b - a + 1 }, (_, i) => c + (a + i));
let seed = 20261;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const months = "BCDEFGHIJKLM".split("");
const groups = {
  "Cash Flow Tracker": [[col("B", 3, 9), 90000], [col("E", 5, 9), 8000], [col("B", 14, 26), 9000], [col("E", 14, 27), 4000], [col("H", 14, 27), 6000]],
  "Non-recurring expenses": [[months.flatMap(m => col(m, 2, 20)), 7000]],
  "Assets": [[col("C", 2, 10), 4000000], [col("F", 2, 10), 700000], [col("I", 2, 10), 500000], [col("M", 2, 10), 6000000]]
};
function random(density, scale) {
  const cells = {};
  for (const s in groups) { cells[s] = {}; for (const [list, max] of groups[s]) for (const c of list) if (rnd() < density) cells[s][c] = Math.round(rnd() * max * (scale[c[0]] || 1)); }
  return cells;
}
const C = "Cash Flow Tracker", N = "Non-recurring expenses", A = "Assets";
const list = [
  { name: "Simple household", cells: { [C]: { B3: 120000, B4: 60000, B7: 7200, B8: 3600, E5: 15000, B14: 28000, B18: 11000, B25: 4500, E14: 8000, E17: 2500, H14: 32000, H15: 9000 }, [N]: { B2: 60000, G2: 60000, D3: 18000, K10: 40000, E12: 75000 }, [A]: { C2: 7500000, I2: 900000, M2: 10000000 } } },
  { name: "Spending more than income", cells: { [C]: { B3: 50000, B14: 22000, B18: 9000, E14: 7000, H14: 15000, H16: 8000 }, [N]: { C15: 24000 }, [A]: {} } },
  { name: "Nothing filled in", cells: { [C]: {}, [N]: {}, [A]: {} } },
  { name: "Every kind of row, decimals", cells: { [C]: { B3: 81234.56, B9: 1500.25, B7: 6000, E9: 1234.5, B26: 999.99, E27: 450.75, H27: 3210.1 }, [N]: { B20: 1000.5, M20: 333.33 }, [A]: { C10: 1.5, I10: 2.5, M10: 3.5 } } }
];
for (const d of [0.3, 0.6, 1]) list.push({ name: `Random figures, ${d * 100}% of cells filled`, cells: random(d, { B: 1 }) });
require("fs").writeFileSync(process.argv[2], JSON.stringify(list));
