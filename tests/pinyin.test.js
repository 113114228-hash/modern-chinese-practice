// node tests/pinyin.test.js — checks every hz/py pair in the lesson splits 1:1.
const assert = require("assert");
const MC = require("./load")();
const L = MC.lessons.b1l1;
let pairs = [];
const add = (o, where) => o && o.hz && o.py && pairs.push([o.hz, o.py, where]);
L.vocabulary.forEach((v) => { add(v, "vocab " + v.id); add(v.ex, "ex " + v.id); });
L.supplementary.forEach((v) => add(v, "supp"));
L.grammar.forEach((g) => g.examples.forEach((e) => add(e, g.id)));
L.dialogues.forEach((d) => d.lines.forEach((e) => add(e, d.id)));
L.conversations.forEach((c) => c.turns.forEach((t) => { add(t.say, c.id); add(t.model, c.id + " model"); }));
L.discussion.forEach((e) => add(e, "discussion"));

let fail = 0;
for (const [hz, py, where] of pairs) {
  const n = MC.util.hanziOnly(hz).length;
  const s = MC.pinyin.split(py, n);
  if (s.length !== n) { fail++; console.log("FAIL", where, hz, py, s.map((x) => x.syl).join("|")); }
}
console.log(`${pairs.length - fail}/${pairs.length} pairs split correctly`);

// syllable structure
const p = (s) => MC.pinyin.split(s, null).map((x) => `${x.initial || "∅"}+${x.final}${x.tone}`).join(" ");
assert.strictEqual(p("zhīdào"), "zh+i1 d+ao4");
assert.strictEqual(p("Yǒuměi"), "∅+iu3 m+ei3");
assert.strictEqual(p("xué"), "x+üe2");
assert.strictEqual(p("kěài"), "k+e3 ∅+ai4");
assert.strictEqual(p("wǎn'ān"), "∅+uan3 ∅+an1");
assert.strictEqual(p("Zhōngguó"), "zh+ong1 g+uo2");
assert.strictEqual(p("xièxie"), "x+ie4 x+ie5");
assert.strictEqual(p("Tā hĕn lèi"), "t+a1 h+en3 l+ei4"); // breve variant used in the slides

// sandhi
const surf = (hz, py) => MC.pinyin.expected(hz, py).map((x) => x.surfaceTone + (x.half3 ? "h" : "")).join("");
assert.strictEqual(surf("你好", "nǐ hǎo"), "23");
assert.strictEqual(surf("我很好", "wǒ hěn hǎo"), "223");
assert.strictEqual(surf("不是", "bù shì"), "24");
assert.strictEqual(surf("我是", "wǒ shì"), "3h4");
assert.strictEqual(surf("我好，你好", "wǒ hǎo, nǐ hǎo"), "2323");
// recognised characters → pinyin via lesson map
assert.deepStrictEqual(MC.pinyin.hanziToSyllables("新同學").map((x) => x.syl), ["xin", "tong", "xue"]);
console.log(fail ? "SOME SPLITS FAILED" : "pinyin tests passed");
process.exit(fail ? 1 : 0);
