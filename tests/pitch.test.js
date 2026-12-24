// node tests/pitch.test.js — synthesise voiced syllables with known tone
// contours and check that the analyser recovers the tones.
const MC = require("./load")();
const SR = 48000;

const CONTOURS = {
  1: (p) => 3,
  2: (p) => -1 + 5 * p * p,
  3: (p) => (p < 0.6 ? -2 - 3.5 * (p / 0.6) : -5.5 + 4.5 * ((p - 0.6) / 0.4)),
  "3h": (p) => -2.5 - 2 * p,
  4: (p) => 4 - 8 * p,
  5: (p) => -1 - 1 * p
};

function synth(tones, baseHz, opts = {}) {
  const sylDur = opts.sylDur || 0.3, gap = opts.gap ?? 0.06, noise = opts.noise ?? 0.003;
  const parts = [];
  let phase = 0;
  const pushSilence = (d) => { for (let i = 0; i < d * SR; i++) parts.push((Math.random() * 2 - 1) * noise); };
  pushSilence(0.2);
  tones.forEach((t, idx) => {
    const dur = t === 5 ? sylDur * 0.55 : t === "3" || t === 3 ? sylDur * 1.2 : sylDur;
    const N = Math.round(dur * SR);
    for (let i = 0; i < N; i++) {
      const p = i / N;
      const f = baseHz * Math.pow(2, CONTOURS[t](p) / 12) * (1 + 0.004 * Math.sin(i / 300)); // slight jitter
      phase += (2 * Math.PI * f) / SR;
      const env = Math.min(1, p * 12, (1 - p) * 12);
      let s = 0;
      for (let k = 1; k <= 8; k++) s += Math.sin(k * phase) / k;
      parts.push(0.25 * env * s + (Math.random() * 2 - 1) * noise);
    }
    if (idx < tones.length - 1) pushSilence(gap);
  });
  pushSilence(0.2);
  return Float32Array.from(parts);
}

let pass = 0, total = 0;
function check(label, tones, baseHz, opts) {
  const expected = tones.map((t) => ({ surfaceTone: t === "3h" ? 3 : t, half3: t === "3h" }));
  const res = MC.pitch.analyze(synth(tones, baseHz, opts), SR, expected);
  const got = res.syllables.map((s) => s.tone);
  const want = tones.map((t) => (t === "3h" ? 3 : t));
  // neutral tone (5) is not classified; just require a syllable was found
  const ok = got.length === want.length && want.every((t, i) => t === 5 || t === got[i]);
  total++; if (ok) pass++;
  console.log(`${ok ? "ok  " : "FAIL"} ${label.padEnd(34)} want ${want.join("")}  got ${got.join("")}  (ref ${res.ref.toFixed(0)} Hz)`);
}

for (const [voice, hz] of [["low voice 110Hz", 110], ["high voice 220Hz", 220]]) {
  MC.pitch.setProfile(null);
  check(`${voice}: 1 2 3 4`, [1, 2, 3, 4], hz);
  check(`${voice}: 4 3 2 1`, [4, 3, 2, 1], hz);
  check(`${voice}: 你好 (2 3)`, [2, 3], hz);
  check(`${voice}: 我很好 (2 2 3)`, [2, 2, 3], hz);
  check(`${voice}: 她是新同學 (1 4 1 2 2)`, [1, 4, 1, 2, 2], hz);
  check(`${voice}: 我是日本人 (3h 4 4 3h 2)`, ["3h", 4, 4, "3h", 2], hz);
  check(`${voice}: 謝謝 (4 5)`, [4, 5], hz);
  check(`${voice}: no gaps 漂亮 (4 4)`, [4, 4], hz, { gap: 0 });
  check(`${voice}: no gaps 知道 (1 4)`, [1, 4], hz, { gap: 0 });
  // single syllables need the speaker profile
  MC.pitch.setProfile({ median: hz });
  for (const t of [1, 2, 3, 4]) check(`${voice}: single tone ${t} (profile)`, [t], hz);
  check(`${voice}: noisy 1 2 3 4`, [1, 2, 3, 4], hz, { noise: 0.02 });
}
console.log(`\n${pass}/${total} tone checks passed`);
process.exit(pass === total ? 0 : 1);
