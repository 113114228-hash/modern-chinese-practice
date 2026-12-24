// node tools/train-tones.js — trains the tone classifier used in the browser.
//
// Training data
//  * native Taiwan Mandarin recordings of the lesson (3 neural voices),
//    labelled with the textbook tones after tone sandhi
//  * synthetic "careful learner" syllables (citation-form contours with random
//    voice pitch, speed, range compression, declination and noise)
// Evaluation: leave-one-voice-out — train on two native voices (+ synthetic),
// test on the third voice, which the model has never heard.
// Output: data/tone-model.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
globalThis.MC = {};
for (const f of ["js/core/mc.js", "js/core/pinyin.js", "js/core/pitch.js", "data/book1/lesson1.js", "data/book1/lesson1.audio.js"])
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"));
const P = MC.pitch;

// deterministic random numbers
let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const randn = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());

/* ---------- collect native texts with pinyin ---------- */
function nativeTexts() {
  const L = MC.lessons.b1l1, V = L.voices, out = [];
  const add = (hz, py, voice) => {
    if (!hz || !py) return;
    const f = MC.audioMap[hz.trim()] && MC.audioMap[hz.trim()][voice];
    if (f && fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).size > 500) out.push({ hz, py, voice, file: f });
  };
  const d = V.default;
  L.vocabulary.forEach((v) => { add(v.hz, v.py, d); v.ex && add(v.ex.hz, v.ex.py, d); });
  L.supplementary.forEach((v) => add(v.hz, v.py, d));
  L.grammar.forEach((g) => g.examples.forEach((e) => add(e.hz, e.py, d)));
  L.discussion.forEach((e) => add(e.hz, e.py, d));
  L.dialogues.forEach((dl) => dl.lines.forEach((l) => { add(l.hz, l.py, V[l.sp]); add(l.hz, l.py, d); }));
  L.conversations.forEach((c) => c.turns.forEach((t) => { add(t.say.hz, t.say.py, V[c.partner]); add(t.model.hz, t.model.py, d); }));
  L.live.forEach((lv) => lv.steps.forEach((s) => {
    add(s.ask.hz, s.ask.py, V[lv.partner]); add(s.hint.hz, s.hint.py, d);
    s.branches.forEach((b) => {
      if (!b.reply) return;
      if (b.slot && b.reply.hz.includes("{X}")) L.slots[b.slot].forEach(([hz, py]) => add(b.reply.hz.replace("{X}", hz), b.reply.py.replace("{X}", py), V[lv.partner]));
      else add(b.reply.hz, b.reply.py, V[lv.partner]);
    });
  }));
  const seen = new Set();
  return out.filter((x) => { const k = x.voice + x.hz; if (seen.has(k)) return false; seen.add(k); return true; });
}

/* ---------- feature extraction through the real browser pipeline ---------- */
function samplesFromAnalysis(samples, sr, hz, py, profileHz, group, out) {
  const exp = MC.pinyin.expected(hz, py);
  P.setProfile(profileHz ? { median: profileHz } : null);
  const res = P.analyze(samples, sr, exp.map((e) => ({ surfaceTone: e.surfaceTone, half3: e.half3 })), { rulesOnly: true });
  if (res.syllables.length !== exp.length) return 0;
  const vecs = P.featureVectors(res.syllables.map((s) => s.features));
  let k = 0;
  exp.forEach((e, i) => {
    if (e.surfaceTone < 1 || e.surfaceTone > 4 || !vecs[i]) return;
    out.push({ x: vecs[i], y: e.surfaceTone - 1, group, rules: res.syllables[i].probs, hz: hz, ch: e.hz });
    k++;
  });
  return k;
}

/* ---------- synthetic careful speech ---------- */
const CONT = {
  1: (p) => 3,
  2: (p) => -1.5 + 5 * p * p,
  3: (p) => (p < 0.6 ? -2 - 3.5 * (p / 0.6) : -5.5 + 4 * ((p - 0.6) / 0.4)),
  h: (p) => -2.5 - 2 * p,
  4: (p) => 4 - 8 * p
};
function synthUtterance() {
  const SR = 16000, n = 1 + Math.floor(rnd() * 6);
  let tones = Array.from({ length: n }, () => 1 + Math.floor(rnd() * 4));
  const surf = tones.map((t, i) => (t === 3 && tones[i + 1] === 3 ? 2 : t));
  // learners often say a full dipping 3rd tone even mid-sentence: keep both forms
  const kinds = surf.map((t, i) => (t === 3 && i < n - 1 && rnd() < 0.5 ? "h" : t));
  const base = 90 + rnd() * 170, comp = 0.55 + rnd() * 0.9, syl = 0.18 + rnd() * 0.2, gap = rnd() < 0.35 ? 0 : rnd() * 0.1;
  const noise = 0.001 + rnd() * (rnd() < 0.3 ? 0.025 : 0.008), out = [];
  const declRate = -rnd() * 0.8;
  let ph = 0;
  const sil = (d) => { for (let i = 0; i < d * SR; i++) out.push((rnd() * 2 - 1) * noise); };
  sil(0.15);
  kinds.forEach((k, idx) => {
    const N = Math.round(syl * (k === 3 ? 1.2 : 1) * SR);
    const decl = declRate * idx, jitter = randn() * 0.5;
    for (let i = 0; i < N; i++) {
      const p = i / N;
      const st = CONT[k](p) * comp + decl + jitter;
      ph += (2 * Math.PI * base * Math.pow(2, st / 12)) / SR;
      let s = 0; for (let h = 1; h <= 6; h++) s += Math.sin(h * ph) / h;
      out.push(0.25 * Math.min(1, p * 10, (1 - p) * 10) * s + (rnd() * 2 - 1) * noise);
    }
    if (idx < n - 1) sil(gap);
  });
  sil(0.15);
  const py = tones.map((t) => MC.pinyin.markTone("ma", t)).join(" ");
  return { samples: Float32Array.from(out), sr: SR, hz: "嗎".repeat(n), py, base };
}

/* ---------- models ---------- */
function standardize(data) {
  const d = data[0].x.length, mean = new Array(d).fill(0), std = new Array(d).fill(0);
  data.forEach((s) => s.x.forEach((v, i) => (mean[i] += v / data.length)));
  data.forEach((s) => s.x.forEach((v, i) => (std[i] += (v - mean[i]) ** 2 / data.length)));
  return { mean, std: std.map((v) => Math.sqrt(v) || 1) };
}
function train(data, hidden, epochs) {
  const { mean, std } = standardize(data);
  const X = data.map((s) => s.x.map((v, i) => (v - mean[i]) / std[i])), Y = data.map((s) => s.y);
  const d = X[0].length, H = hidden || d, K = 4;
  const init = (r, c, sc) => Array.from({ length: r }, () => Array.from({ length: c }, () => randn() * sc));
  const W1 = hidden ? init(H, d, Math.sqrt(1 / d)) : null, b1 = hidden ? new Array(H).fill(0) : null;
  const W2 = init(K, H, Math.sqrt(1 / H)), b2 = new Array(K).fill(0);
  const params = [W1, b1, W2, b2].filter(Boolean);
  const m = params.map((p) => JSON.parse(JSON.stringify(p)).map((r) => (Array.isArray(r) ? r.map(() => 0) : 0)));
  const v = m.map((p) => JSON.parse(JSON.stringify(p)));
  const lr = 0.01, l2 = 1e-3, B = 64;
  // class weights to balance tones
  const cnt = [0, 0, 0, 0]; Y.forEach((y) => cnt[y]++);
  const cw = cnt.map((c) => Y.length / (4 * Math.max(1, c)));
  let step = 0;
  for (let ep = 0; ep < epochs; ep++) {
    const idx = X.map((_, i) => i).sort(() => rnd() - 0.5);
    for (let s0 = 0; s0 < idx.length; s0 += B) {
      const batch = idx.slice(s0, s0 + B);
      const g = params.map((p) => JSON.parse(JSON.stringify(p)).map((r) => (Array.isArray(r) ? r.map(() => 0) : 0)));
      for (const i of batch) {
        const x = X[i];
        const hdn = hidden ? W1.map((row, j) => Math.tanh(row.reduce((a, w, q) => a + w * x[q], b1[j]))) : x;
        const z = W2.map((row, k) => row.reduce((a, w, j) => a + w * hdn[j], b2[k]));
        const mx = Math.max(...z), e = z.map((t) => Math.exp(t - mx)), tot = e.reduce((a, b) => a + b, 0);
        const dz = e.map((t, k) => (t / tot - (k === Y[i] ? 1 : 0)) * cw[Y[i]] / batch.length);
        const gW2 = g[hidden ? 2 : 0], gb2 = g[hidden ? 3 : 1];
        for (let k = 0; k < K; k++) { gb2[k] += dz[k]; for (let j = 0; j < H; j++) gW2[k][j] += dz[k] * hdn[j]; }
        if (hidden) {
          for (let j = 0; j < H; j++) {
            let dh = 0; for (let k = 0; k < K; k++) dh += dz[k] * W2[k][j];
            dh *= 1 - hdn[j] * hdn[j];
            g[1][j] += dh;
            for (let q = 0; q < d; q++) g[0][j][q] += dh * x[q];
          }
        }
      }
      step++;
      params.forEach((p, pi) => {
        const upd = (pv, gv, mv, vv, isW) => {
          const gg = gv + (isW ? l2 * pv : 0);
          const m1 = 0.9 * mv + 0.1 * gg, v1 = 0.999 * vv + 0.001 * gg * gg;
          return [pv - (lr * (m1 / (1 - 0.9 ** step))) / (Math.sqrt(v1 / (1 - 0.999 ** step)) + 1e-8), m1, v1];
        };
        if (Array.isArray(p[0])) p.forEach((row, r) => row.forEach((pv, c) => { const [a, b, cc] = upd(pv, g[pi][r][c], m[pi][r][c], v[pi][r][c], true); row[c] = a; m[pi][r][c] = b; v[pi][r][c] = cc; }));
        else p.forEach((pv, c) => { const [a, b, cc] = upd(pv, g[pi][c], m[pi][c], v[pi][c], false); p[c] = a; m[pi][c] = b; v[pi][c] = cc; });
      });
    }
  }
  const round = (a) => (Array.isArray(a) ? a.map(round) : +a.toFixed(5));
  return { mean: round(mean), std: round(std), W1: W1 && round(W1), b1: b1 && round(b1), W2: round(W2), b2: round(b2) };
}
// "either" judging: a syllable counts as the expected tone if the careful-speech
// rules OR the native-speech model hear it. Reports how often a correct tone is
// accepted, and how often a WRONG tone would be accepted (false acceptance).
function eitherStats(model, data) {
  P.setModel(model);
  let acc = 0, fa = 0, faN = 0;
  for (const s of data) {
    const mp = P.modelProbs(s.x);
    const rp = s.rules.indexOf(Math.max(...s.rules)), mpi = mp.indexOf(Math.max(...mp));
    if (rp === s.y || mpi === s.y) acc++;
    for (let w = 0; w < 4; w++) if (w !== s.y) { faN++; if (rp === w || mpi === w) fa++; }
  }
  P.setModel(null);
  return { acc: acc / data.length, fa: fa / faN };
}
function accuracy(model, data, ruleWeight) {
  let ok = 0;
  for (const s of data) {
    let p;
    if (model) { P.setModel(model); const mp = P.modelProbs(s.x); p = mp.map((v, k) => (1 - ruleWeight) * v + ruleWeight * s.rules[k]); }
    else p = s.rules;
    const pred = p.indexOf(Math.max(...p));
    if (pred === s.y) ok++;
  }
  P.setModel(null);
  return data.length ? ok / data.length : 0;
}

(async () => {
  const { MPEGDecoder } = await import("mpg123-decoder");
  const decode = async (file) => {
    const dd = new MPEGDecoder(); await dd.ready;
    const r = dd.decode(new Uint8Array(fs.readFileSync(path.join(ROOT, file)))); dd.free();
    return { samples: r.channelData[0], sr: r.sampleRate };
  };
  P.setModel(null);
  const texts = nativeTexts();
  console.log(`native recordings: ${texts.length}`);
  // pass 1: each voice's typical pitch (its "profile"), from multi-syllable recordings
  const meds = {};
  const audio = [];
  for (const t of texts) {
    const a = await decode(t.file);
    audio.push(Object.assign({}, t, a));
    if (MC.util.hanziOnly(t.hz).length >= 3) {
      P.setProfile(null);
      const r = P.analyze(a.samples, a.sr, null, { rulesOnly: true });
      if (r.uttMedian) (meds[t.voice] = meds[t.voice] || []).push(r.uttMedian);
    }
  }
  const prof = {}; for (const v in meds) prof[v] = P.median(meds[v]);
  console.log("voice profiles (Hz):", Object.entries(prof).map(([v, m]) => v.replace(/zh-TW-|Neural/g, "") + " " + m.toFixed(0)).join(", "));
  // pass 2: features
  const native = [];
  for (const a of audio) samplesFromAnalysis(a.samples, a.sr, a.hz, a.py, prof[a.voice], a.voice, native);
  const synth = [], synthTest = [];
  for (let i = 0; i < 1400; i++) { const u = synthUtterance(); samplesFromAnalysis(u.samples, u.sr, u.hz, u.py, u.base, "synth", synth); }
  for (let i = 0; i < 400; i++) { const u = synthUtterance(); samplesFromAnalysis(u.samples, u.sr, u.hz, u.py, u.base, "synth", synthTest); }
  console.log(`syllables: native ${native.length}, synthetic ${synth.length} (+${synthTest.length} held-out)`);

  // leave-one-voice-out
  const voices = [...new Set(native.map((s) => s.group))];
  const configs = [["rules only", null], ["linear", 0], ["MLP-16", 16], ["MLP-32", 32]];
  const results = {};
  for (const [name, hidden] of configs) {
    const accs = [], accsBlend = [], synthAcc = [];
    for (const held of voices) {
      const testSet = native.filter((s) => s.group === held);
      if (hidden === null) { accs.push(accuracy(null, testSet, 0)); synthAcc.push(accuracy(null, synthTest, 0)); continue; }
      const m = train(native.filter((s) => s.group !== held).concat(synth), hidden, 60);
      accs.push(accuracy(m, testSet, 0));
      accsBlend.push(accuracy(m, testSet, 0.25));
      const es = eitherStats(m, testSet), esS = eitherStats(m, synthTest);
      (results._either = results._either || {})[name] = (results._either[name] || []).concat([[es.acc, es.fa, esS.acc, esS.fa]]);
      synthAcc.push(accuracy(m, synthTest, 0));
    }
    const avg = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 1000) / 10 : null);
    results[name] = { native: avg(accs), blend: avg(accsBlend), synth: avg(synthAcc) };
    console.log(`${name.padEnd(11)} unseen-voice accuracy ${String(avg(accs)).padStart(5)}%` +
      (accsBlend.length ? `   (+25% rules: ${avg(accsBlend)}%)` : "") + `   careful-speech accuracy ${avg(synthAcc)}%   per voice: ${accs.map((a) => Math.round(a * 100) + "%").join(" / ")}`);
  }
  for (const name in results._either || {}) {
    const r = results._either[name], av = (k) => Math.round((r.reduce((a, x) => a + x[k], 0) / r.length) * 1000) / 10;
    console.log(`either(rules|${name}): native accepted ${av(0)}%, wrong tone accepted ${av(1)}%   careful accepted ${av(2)}%, wrong accepted ${av(3)}%`);
  }
  { // baseline: rules alone, wrong-tone acceptance
    let fa = 0, n2 = 0; for (const s of native) { const rp = s.rules.indexOf(Math.max(...s.rules)); for (let w = 0; w < 4; w++) if (w !== s.y) { n2++; if (rp === w) fa++; } }
    console.log(`rules alone: wrong tone accepted ${Math.round(fa / n2 * 1000) / 10}% on native speech`);
  }
  const eitherInfo = results._either;
  delete results._either;
  // pick the best trained configuration and fit it on all data
  const best = configs.filter((c) => c[1] !== null).map((c) => [c, results[c[0]]])
    .sort((a, b) => (b[1].native + b[1].synth) - (a[1].native + a[1].synth))[0];
  const final = train(native.concat(synth), best[0][1], 80);
  const er = eitherInfo[best[0][0]], av = (k) => Math.round((er.reduce((a, x) => a + x[k], 0) / er.length) * 1000) / 10;
  final.info = { trained: new Date().toISOString().slice(0, 10), config: best[0][0],
    unseenVoiceAccuracy: best[1].native, rulesOnlyUnseenVoiceAccuracy: results["rules only"].native,
    eitherJudgeAcceptsNative: av(0), eitherJudgeAcceptsWrongTone: av(1), carefulSpeechAccuracy: best[1].synth,
    nativeSyllables: native.length, syntheticSyllables: synth.length };
  fs.writeFileSync(path.join(ROOT, "data/tone-model.js"),
    "/* Tone classifier trained by tools/train-tones.js on native Taiwan Mandarin speech\n   + synthetic careful speech. Do not edit by hand. */\nMC.pitch.setModel(" + JSON.stringify(final) + ");\n");
  console.log(`saved data/tone-model.js (${best[0][0]})`, final.info);
})();
