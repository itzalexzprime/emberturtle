// node --test tests
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const P = require("../home/palette.js");
const random = () => "#" + Math.floor(Math.random() * 0x1000000).toString(16).padStart(6, "0");

test("codes survive a round trip", () => {
  assert.deepStrictEqual(P.parse("d60-e8742a-4c9bff"), { dark: true, strength: 60, colors: ["#e8742a", "#4c9bff"] });
  assert.strictEqual(P.format(P.parse("l5-ffffff")), "l5-ffffff");
});
test("links and bare codes are accepted", () => {
  assert.strictEqual(P.fromText(" https://itzalexzprime.github.io/emberturtle/theme.html#D60-E8742A "), "d60-e8742a");
  assert.strictEqual(P.fromText("d60-e8742a"), "d60-e8742a");
});
test("anything else is refused", () => {
  const bad = ["", null, "d101-ffffff", "d60", "d60-fff", "x60-ffffff", "d60-ffffff-ffffff-ffffff-ffffff-ffffff-ffffff",
    "d60-ffffff;} body{display:none", "d60-ffffff\n", "javascript:alert(1)#d60-zzzzzz", "d060-ffffff"];
  bad.forEach(code => { assert.strictEqual(P.parse(code), null, String(code)); assert.strictEqual(P.build(code), null); });
});
test("every theme stays readable", () => {
  const extremes = ["#000000", "#ffffff", "#ffff00", "#0000ff", "#ff0000", "#00ff00", "#808080"];
  for (let i = 0; i < 3000; i++) {
    const colors = Array.from({ length: 1 + i % 5 }, () => (Math.random() < 0.4 ? extremes[Math.floor(Math.random() * 7)] : random()));
    const code = P.format({ dark: i % 2 === 0, strength: [0, 50, 100][i % 3], colors }), t = P.build(code, i % 4 ? undefined : "#f2f2f2");
    [t.base, t.surface, t.raised, ...t.stops].forEach(b => assert.ok(P.contrast(t.text, b) >= 6, `${code} text on ${b}: ${P.contrast(t.text, b)}`));
    [t.raised, ...t.stops].forEach(b => assert.ok(P.contrast(t.muted, b) >= 4.5, `${code} muted on ${b}`));
    [t.base, t.raised, ...t.stops].forEach(b => assert.ok(P.contrast(t.accent, b) >= 3, `${code} accent on ${b}`));
    assert.ok(P.contrast(t.accent, t.onAccent) >= 4.5, `${code} text on accent`);
  }
});
test("the website uses the same palette code", () => {
  const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  assert.strictEqual(read("docs/palette.js"), read("home/palette.js"));
});
