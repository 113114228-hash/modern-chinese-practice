// node tests/evaluator.test.js
const assert = require("assert");
const MC = require("./load")();
const SR = 48000;
function synth(contours, hz) {
  const out = []; let ph = 0;
  const sil = (d) => { for (let i = 0; i < d * SR; i++) out.push((Math.random() * 2 - 1) * 0.002); };
  sil(0.2);
  contours.forEach((c) => {
    const N = 0.3 * SR;
    for (let i = 0; i < N; i++) {
      const p = i / N; ph += (2 * Math.PI * hz * Math.pow(2, c(p) / 12)) / SR;
      let s = 0; for (let k = 1; k <= 6; k++) s += Math.sin(k * ph) / k;
      out.push(0.25 * Math.min(1, p * 12, (1 - p) * 12) * s);
    }
    sil(0.06);
  });
  return Float32Array.from(out);
}
const T = { 1: () => 3, 2: (p) => -1 + 5 * p * p, 4: (p) => 4 - 8 * p };

// 1) perfect: 喝茶 hē chá
let r = MC.evaluator.evaluate({ hz: "喝茶", py: "hē chá", samples: synth([T[1], T[2]], 200), sampleRate: SR, transcripts: [{ text: "喝茶" }] });
console.log("perfect:", r.overall, r.verdict, r.parts);
assert.ok(r.overall >= 85 && r.verdict === "excellent");

// 2) tone error: 茶 said with a falling tone
r = MC.evaluator.evaluate({ hz: "喝茶", py: "hē chá", samples: synth([T[1], T[4]], 200), sampleRate: SR, transcripts: [{ text: "喝茶" }] });
console.log("tone error:", r.overall, r.verdict, r.feedback.map((f) => f.text));
assert.strictEqual(r.syllables[1].toneOk, false);
assert.ok(r.verdict !== "excellent");

// 3) final error: 姓 xìng heard as 新 xīn (-ing → -in)
r = MC.evaluator.evaluate({ hz: "姓", py: "xìng", samples: null, transcripts: [{ text: "新" }] });
console.log("final error:", r.overall, r.feedback.map((f) => f.text));
assert.strictEqual(r.syllables[0].finalOk, false);
assert.strictEqual(r.syllables[0].initialOk, true);
assert.ok(r.feedback.some((f) => f.type === "tip" && /-ng/.test(f.text)));

// 4) missing syllable: 她是新同學 heard as 她是同學
r = MC.evaluator.evaluate({ hz: "她是新同學", py: "Tā shì xīn tóngxué", samples: null, transcripts: [{ text: "她是同學" }] });
console.log("missing:", r.overall, r.feedback.map((f) => f.text));
assert.ok(r.syllables[2].missing);

// 5) silence
r = MC.evaluator.evaluate({ hz: "你好", py: "nǐ hǎo", samples: new Float32Array(SR), sampleRate: SR, transcripts: [] });
assert.strictEqual(r.error, "no-speech");
console.log("evaluator tests passed");
