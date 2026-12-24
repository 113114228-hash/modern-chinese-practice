// node tests/voice.test.js — validates the native Taiwan recordings:
//  (1) every voice in the manifest is a zh-TW (Taiwan) voice
//  (2) the tone analyser hears the textbook tones in native speech
//      (this measures the analyser on real, natural Mandarin — not synthetic tones)
//  (3) Taiwan-specific pronunciation: 喜歡 = xǐhuān (歡 full 1st tone; Beijing: neutral)
const fs = require("fs"), path = require("path"), vm = require("vm");
const MC = require("./load")();
const ROOT = path.join(__dirname, "..");
// (1) covers every lesson's recordings; (2) and (3) use Lesson 1
const manifests = fs.readdirSync(path.join(ROOT, "data/book1")).filter((f) => /\.audio\.js$/.test(f));
for (const f of manifests.filter((f) => f !== "lesson1.audio.js").concat("lesson1.audio.js")) vm.runInThisContext(fs.readFileSync(path.join(ROOT, "data/book1", f), "utf8"));

(async () => {
  const { MPEGDecoder } = await import("mpg123-decoder");
  const decode = async (file) => {
    const dec = new MPEGDecoder();
    await dec.ready;
    const r = dec.decode(new Uint8Array(fs.readFileSync(path.join(ROOT, file))));
    dec.free();
    return { samples: r.channelData[0], sampleRate: r.sampleRate };
  };

  const L = MC.lessons.b1l1, V = L.voices;
  const items = [];
  const okFile = (f) => fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).size >= 500;
  const add = (hz, py, voice) => { const f = MC.audioMap[hz] && MC.audioMap[hz][voice]; if (f && okFile(f)) items.push({ hz, py, voice, file: f }); };
  L.vocabulary.forEach((v) => { add(v.hz, v.py, V.default); v.ex && add(v.ex.hz, v.ex.py, V.default); });
  L.grammar.forEach((g) => g.examples.forEach((e) => add(e.hz, e.py, V.default)));
  L.dialogues.forEach((d) => d.lines.forEach((l) => add(l.hz, l.py, V[l.sp])));
  L.live.forEach((lv) => lv.steps.forEach((s) => add(s.ask.hz, s.ask.py, V[lv.partner])));

  // (1)
  const voices = new Set();
  Object.values(MC.audioMap).forEach((m) => Object.keys(m).forEach((v) => voices.add(v)));
  const nonTW = [...voices].filter((v) => !/^zh-TW-/.test(v));
  const files = Object.values(MC.audioMap).flatMap((m) => Object.values(m));
  const missing = files.filter((f) => !fs.existsSync(path.join(ROOT, f)) || fs.statSync(path.join(ROOT, f)).size < 500);
  console.log(`(1) voices: ${[...voices].join(", ")} → ${nonTW.length ? "FAIL " + nonTW : "PASS (all zh-TW Taiwan)"}; ${files.length} files in ${manifests.length} lessons, ${missing.length} missing`);

  // (2)
  const stats = {}, conf = {}, mism = [];
  let segOk = 0, rulesOk = 0, rulesN = 0;
  const cache = {};
  for (const it of items) {
    const { samples, sampleRate } = await decode(it.file);
    const exp = MC.pinyin.expected(it.hz, it.py);
    const res = MC.pitch.analyze(samples, sampleRate, exp.map((e) => ({ surfaceTone: e.surfaceTone, half3: e.half3 })), { useProfile: false });
    cache[it.hz + "|" + it.voice] = res;
    const resR = MC.pitch.analyze(samples, sampleRate, exp.map((e) => ({ surfaceTone: e.surfaceTone, half3: e.half3 })), { useProfile: false, rulesOnly: true });
    exp.forEach((e, i) => { if (e.surfaceTone !== 5 && resR.syllables[i]) { rulesN++; if (resR.syllables[i].tone === e.surfaceTone) rulesOk++; } });
    if (res.syllables.length !== exp.length) { mism.push(`SEGMENTS ${it.hz}: ${res.syllables.length} found, ${exp.length} expected`); continue; }
    segOk++;
    exp.forEach((e, i) => {
      if (e.surfaceTone === 5) return;
      const got = res.syllables[i].tone;
      const k = it.voice.replace(/zh-TW-|Neural/g, "");
      stats[k] = stats[k] || { ok: 0, n: 0 }; stats[k].n++;
      const key = "T" + e.surfaceTone + (e.half3 ? "h" : "");
      conf[key] = conf[key] || [0, 0, 0, 0, 0]; conf[key][got]++;
      if (got === e.surfaceTone) stats[k].ok++;
      else mism.push(`${it.hz} → ${e.hz} want T${e.surfaceTone}${e.half3 ? "(half)" : ""} got T${got}`);
    });
  }
  let ok = 0, n = 0;
  console.log(`(2) ${items.length} native recordings; syllable segmentation matched in ${segOk} (${Math.round((segOk / items.length) * 100)}%)`);
  for (const k in stats) { ok += stats[k].ok; n += stats[k].n; console.log(`    ${k.padEnd(10)} ${stats[k].ok}/${stats[k].n} = ${Math.round((stats[k].ok / stats[k].n) * 100)}%`); }
  const agreement = Math.round((ok / n) * 100);
  console.log(`    TONE AGREEMENT native vs textbook: rules only ${Math.round((rulesOk / rulesN) * 100)}%  →  rules + native model ${ok}/${n} = ${agreement}%`);
  const info = MC.pitch.getModel() && MC.pitch.getModel().info;
  if (info) console.log(`    (training data includes these voices; on a voice the model never heard: ${info.eitherJudgeAcceptsNative}% of correct tones accepted vs ${info.rulesOnlyUnseenVoiceAccuracy}% rules only; wrong tones accepted ${info.eitherJudgeAcceptsWrongTone}%)`);
  console.log("    confusion (expected → classified T1 T2 T3 T4):");
  Object.keys(conf).sort().forEach((k) => console.log(`      ${k.padEnd(4)}` + conf[k].slice(1).map((x) => String(x).padStart(5)).join("")));

  // (3)
  const xh = cache["喜歡|" + V.default];
  const s = xh && xh.syllables[1];
  const twPass = s && s.tone === 1 && s.features.duration > 0.12;
  console.log(`(3) 喜歡 xǐhuān: 歡 = T${s && s.tone}, ${s ? s.features.duration.toFixed(2) : "?"}s → ${twPass ? "PASS (full 1st tone = Taiwan standard)" : "CHECK"}`);

  if (process.argv.includes("-v")) mism.forEach((m) => console.log("   ", m));
  else console.log(`    (${mism.length} mismatches; run with -v to list)`);
  const pass = !nonTW.length && !missing.length && agreement >= 80;
  console.log(pass ? "voice tests passed" : "VOICE TESTS FAILED");
  process.exit(pass ? 0 : 1);
})();
