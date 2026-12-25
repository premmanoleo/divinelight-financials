/* Built pages: links and images exist, one h1, yellow marks follow data/details.json. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), pages = fs.readdirSync(root).filter(f => f.endsWith(".html"));
const D = JSON.parse(fs.readFileSync(path.join(root, "data/details.json"), "utf8"));
const read = f => fs.readFileSync(path.join(root, f), "utf8");
test("every local link, image and script exists", () => {
  for (const p of pages) for (const [, u] of read(p).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#)/.test(u)) continue;
    const [f, id] = u.split("#");
    assert.ok(fs.existsSync(path.join(root, f)), `${p} -> ${u}`);
    if (id) assert.ok(read(f).includes(`id="${id}"`) || read(f).includes(`data-calc="${id}"`), `${p} -> ${u}`);
  }
});
test("each page has one h1 and stays out of search engines", () => {
  for (const p of pages) { assert.strictEqual((read(p).match(/<h1/g) || []).length, 1, p); assert.ok(read(p).includes("noindex"), p); }
});
test("unconfirmed text details are never shown without the yellow mark", () => {
  for (const k in D) if (!D[k].confirmed && typeof D[k].value === "string" && !["legalName"].includes(k))
    for (const p of pages) { const plain = read(p).replace(/<mark class="todo"[\s\S]*?<\/mark>/g, ""); assert.ok(!plain.includes(D[k].value), `${p}: ${k}`); }
});
test("every calculator tile has a calculator", () => {
  const ids = [...read("calculators.html").matchAll(/data-calc="([^"]+)"/g)].map(m => m[1]), js = read("js/calculators.js");
  assert.strictEqual(ids.length, 11); for (const i of ids) assert.ok(js.includes(`id: "${i}"`), i);
});
